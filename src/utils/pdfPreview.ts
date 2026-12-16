import * as pdfjsLib from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import type { RenderedJpgPage } from '../types/pdf';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

const activeRenderTasks = new WeakMap<HTMLCanvasElement, pdfjsLib.RenderTask>();

export async function loadPdfJsDocument(bytes: Uint8Array): Promise<pdfjsLib.PDFDocumentProxy> {
  // Always slice bytes so pdfjs transferring the buffer to its WebWorker does not detach the caller's Uint8Array
  const loadingTask = pdfjsLib.getDocument({ data: bytes.slice() });
  return loadingTask.promise;
}

export async function renderPdfPageToCanvas(
  pdfDoc: pdfjsLib.PDFDocumentProxy,
  pageNumber: number,
  canvas: HTMLCanvasElement,
  targetWidth = 240,
  extraRotation = 0,
  signal?: AbortSignal
): Promise<boolean> {
  if (signal?.aborted) return false;

  const previousTask = activeRenderTasks.get(canvas);
  if (previousTask) {
    try {
      previousTask.cancel();
    } catch {
      // Ignore cancellation errors
    }
    activeRenderTasks.delete(canvas);
  }

  try {
    const page = await pdfDoc.getPage(pageNumber);
    if (signal?.aborted) return false;

    const baseRotation = page.rotate || 0;
    const totalRotation = (baseRotation + extraRotation) % 360;

    const unscaledRotated = page.getViewport({ scale: 1, rotation: totalRotation });
    if (unscaledRotated.width <= 0 || unscaledRotated.height <= 0) return false;

    const scale = targetWidth / unscaledRotated.width;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const viewport = page.getViewport({ scale: scale * dpr, rotation: totalRotation });

    canvas.width = Math.max(1, Math.floor(viewport.width));
    canvas.height = Math.max(1, Math.floor(viewport.height));
    // Preserve exact aspect ratio across mobile/desktop containers and landscape rotations
    canvas.style.aspectRatio = `${canvas.width} / ${canvas.height}`;

    const ctx = canvas.getContext('2d');
    if (!ctx || signal?.aborted) return false;

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    const renderTask = page.render({
      canvasContext: ctx,
      canvas,
      viewport,
    });
    activeRenderTasks.set(canvas, renderTask);

    await renderTask.promise;
    if (activeRenderTasks.get(canvas) === renderTask) {
      activeRenderTasks.delete(canvas);
    }
    return !signal?.aborted;
  } catch (err) {
    if (signal?.aborted) return false;
    const name = err instanceof Error ? err.name : '';
    if (name !== 'RenderingCancelledException') {
      console.error('PDF page render error:', err);
    }
    return false;
  }
}

export async function renderPdfToJpgImages(
  bytes: Uint8Array,
  originalFileName: string,
  options: {
    scale: number;
    quality: number;
    onProgress?: (current: number, total: number) => void;
    signal?: AbortSignal;
  }
): Promise<RenderedJpgPage[]> {
  const doc = await loadPdfJsDocument(bytes);
  const totalPages = doc.numPages;
  const baseName = originalFileName.replace(/\.pdf$/i, '');
  const results: RenderedJpgPage[] = [];
  const padDigits = String(totalPages).length;

  try {
    for (let pageNum = 1; pageNum <= totalPages; pageNum++) {
      if (options.signal?.aborted) {
        throw new Error('Conversion cancelled.');
      }

      options.onProgress?.(pageNum, totalPages);

      const page = await doc.getPage(pageNum);
      const viewport = page.getViewport({ scale: options.scale });

      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.floor(viewport.width));
      canvas.height = Math.max(1, Math.floor(viewport.height));

      const ctx = canvas.getContext('2d');
      if (!ctx) {
        throw new Error('Browser canvas 2D context is unavailable.');
      }

      // Fill solid white background so transparent PDFs convert cleanly to JPG instead of black
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      const renderTask = page.render({
        canvasContext: ctx,
        canvas,
        viewport,
      });

      await renderTask.promise;

      const blob = await new Promise<Blob>((resolve, reject) => {
        canvas.toBlob(
          (resultBlob) => {
            if (resultBlob) resolve(resultBlob);
            else reject(new Error(`Failed to encode page ${pageNum} as JPG.`));
          },
          'image/jpeg',
          options.quality
        );
      });

      const pageTag = String(pageNum).padStart(padDigits, '0');
      results.push({
        pageNumber: pageNum,
        fileName: `${baseName}_page_${pageTag}.jpg`,
        width: canvas.width,
        height: canvas.height,
        size: blob.size,
        blob,
        previewUrl: URL.createObjectURL(blob),
      });

      // Yield briefly so UI progress stays responsive on large PDFs
      await new Promise((r) => setTimeout(r, 0));
    }

    return results;
  } finally {
    void doc.loadingTask.destroy();
  }
}
