import {
  PDFDocument,
  PDFName,
  PDFNumber,
  PDFRawStream,
  StandardFonts,
} from 'pdf-lib';
import {
  AlreadyEncryptedError,
  PasswordEncodingError,
  encryptPDF,
} from '@pdfsmaller/pdf-encrypt-lite';
import type {
  CompressionLevel,
  CompressionResult,
  OcrPageResult,
  PdfFileItem,
  ProcessedPdfResult,
  ProtectPdfPermissions,
  SignaturePlacement,
} from '../types/pdf';
import { loadPdfJsDocument } from './pdfPreview';

const COMPRESSION_PRESETS: Record<
  CompressionLevel,
  { jpegQuality: number; maxDim: number; rasterScale: number }
> = {
  low: { jpegQuality: 0.84, maxDim: 1800, rasterScale: 1.5 },
  medium: { jpegQuality: 0.64, maxDim: 1350, rasterScale: 1.2 },
  high: { jpegQuality: 0.42, maxDim: 960, rasterScale: 0.95 },
};

async function recompressJpegBytesInBrowser(
  jpegBytes: Uint8Array,
  quality: number,
  maxDim: number
): Promise<{ bytes: Uint8Array; width: number; height: number } | null> {
  if (typeof document === 'undefined' || typeof Blob === 'undefined') {
    return null;
  }

  const copy = new Uint8Array(jpegBytes.byteLength);
  copy.set(jpegBytes);
  const blob = new Blob([copy.buffer], { type: 'image/jpeg' });
  const url = URL.createObjectURL(blob);

  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Failed to decode JPEG image'));
      el.src = url;
    });

    const origW = img.naturalWidth || img.width;
    const origH = img.naturalHeight || img.height;
    if (origW <= 0 || origH <= 0) return null;

    const longest = Math.max(origW, origH);
    const ratio = longest > maxDim ? maxDim / longest : 1;
    const targetW = Math.max(1, Math.round(origW * ratio));
    const targetH = Math.max(1, Math.round(origH * ratio));

    const canvas = document.createElement('canvas');
    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;

    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, targetW, targetH);
    ctx.drawImage(img, 0, 0, targetW, targetH);

    const outBlob = await new Promise<Blob | null>((resolve) => {
      canvas.toBlob((b) => resolve(b), 'image/jpeg', quality);
    });
    if (!outBlob) return null;

    const outBytes = new Uint8Array(await outBlob.arrayBuffer());
    return { bytes: outBytes, width: targetW, height: targetH };
  } catch {
    return null;
  } finally {
    URL.revokeObjectURL(url);
  }
}

export async function compressPdfFile(
  item: PdfFileItem,
  level: CompressionLevel,
  options: {
    rasterizePages?: boolean;
    onProgress?: (current: number, total: number) => void;
  } = {}
): Promise<CompressionResult> {
  const preset = COMPRESSION_PRESETS[level];
  const baseName = item.name.replace(/\.pdf$/i, '');

  if (options.rasterizePages) {
    const pdfJsDoc = await loadPdfJsDocument(item.bytes);
    const outDoc = await PDFDocument.create();
    const total = pdfJsDoc.numPages;

    try {
      for (let pageNum = 1; pageNum <= total; pageNum++) {
        options.onProgress?.(pageNum, total);
        const page = await pdfJsDoc.getPage(pageNum);
        const viewport = page.getViewport({ scale: preset.rasterScale });

        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.floor(viewport.width));
        canvas.height = Math.max(1, Math.floor(viewport.height));
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          throw new Error('Canvas 2D context is unavailable.');
        }

        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        await page.render({ canvasContext: ctx, canvas, viewport }).promise;

        const jpgBlob = await new Promise<Blob>((resolve, reject) => {
          canvas.toBlob(
            (b) => (b ? resolve(b) : reject(new Error('Failed to encode compressed page.'))),
            'image/jpeg',
            preset.jpegQuality
          );
        });

        const jpgBytes = new Uint8Array(await jpgBlob.arrayBuffer());
        const embedded = await outDoc.embedJpg(jpgBytes);
        const origPtViewport = page.getViewport({ scale: 1 });
        const pdfPage = outDoc.addPage([origPtViewport.width, origPtViewport.height]);
        pdfPage.drawImage(embedded, {
          x: 0,
          y: 0,
          width: origPtViewport.width,
          height: origPtViewport.height,
        });

        await new Promise((r) => setTimeout(r, 0));
      }

      const savedBytes = await outDoc.save({ useObjectStreams: true });
      const processedSize = savedBytes.byteLength;
      const diff = item.size - processedSize;
      const reductionPercent = item.size > 0 ? (diff / item.size) * 100 : 0;

      return {
        bytes: savedBytes,
        fileName: `${baseName}_compressed.pdf`,
        pageCount: outDoc.getPageCount(),
        originalSize: item.size,
        processedSize,
        reductionPercent,
        optimizedImagesCount: total,
        didReduce: processedSize < item.size,
        usedRasterize: true,
      };
    } finally {
      void pdfJsDoc.loadingTask.destroy();
    }
  }

  // Non-destructive mode: optimize embedded JPEG XObjects + re-pack with object streams
  const doc = await PDFDocument.load(item.bytes);
  let optimizedImagesCount = 0;

  const indirectObjects = doc.context.enumerateIndirectObjects();
  const imageEntries = indirectObjects.filter(([, obj]) => {
    if (!(obj instanceof PDFRawStream)) return false;
    const subtype = obj.dict.get(PDFName.of('Subtype'));
    const filter = obj.dict.get(PDFName.of('Filter'));
    const hasSMask = obj.dict.has(PDFName.of('SMask'));
    const hasDecodeParms = obj.dict.has(PDFName.of('DecodeParms'));
    return (
      subtype === PDFName.of('Image') &&
      filter === PDFName.of('DCTDecode') &&
      !hasSMask &&
      !hasDecodeParms
    );
  });

  for (let idx = 0; idx < imageEntries.length; idx++) {
    const [ref, obj] = imageEntries[idx];
    if (!(obj instanceof PDFRawStream)) continue;
    options.onProgress?.(idx + 1, imageEntries.length);

    const originalContents = obj.contents;
    if (originalContents.byteLength < 8 * 1024) continue; // Skip tiny icons/thumbnails

    const recompressed = await recompressJpegBytesInBrowser(
      originalContents,
      preset.jpegQuality,
      preset.maxDim
    );

    if (recompressed && recompressed.bytes.byteLength < originalContents.byteLength * 0.96) {
      const nextDict = obj.dict.clone(doc.context);
      nextDict.set(PDFName.of('Width'), PDFNumber.of(recompressed.width));
      nextDict.set(PDFName.of('Height'), PDFNumber.of(recompressed.height));
      nextDict.set(PDFName.of('ColorSpace'), PDFName.of('DeviceRGB'));
      nextDict.set(PDFName.of('BitsPerComponent'), PDFNumber.of(8));
      nextDict.set(PDFName.of('Filter'), PDFName.of('DCTDecode'));
      nextDict.set(PDFName.of('Length'), PDFNumber.of(recompressed.bytes.byteLength));
      doc.context.assign(ref, PDFRawStream.of(nextDict, recompressed.bytes));
      optimizedImagesCount += 1;
    }
  }

  const savedBytes = await doc.save({ useObjectStreams: true });
  const processedSize = savedBytes.byteLength;
  const diff = item.size - processedSize;
  const reductionPercent = item.size > 0 ? (diff / item.size) * 100 : 0;

  return {
    bytes: savedBytes,
    fileName: `${baseName}_compressed.pdf`,
    pageCount: doc.getPageCount(),
    originalSize: item.size,
    processedSize,
    reductionPercent,
    optimizedImagesCount,
    didReduce: processedSize < item.size,
    usedRasterize: false,
  };
}

export async function signPdfFile(
  item: PdfFileItem,
  signatureBytes: Uint8Array,
  signatureFormat: 'png' | 'jpg',
  placement: SignaturePlacement
): Promise<ProcessedPdfResult> {
  if (placement.pageNumber < 1 || placement.pageNumber > item.pageCount) {
    throw new Error(`Invalid page number ${placement.pageNumber}.`);
  }

  const doc = await PDFDocument.load(item.bytes);
  const embedded =
    signatureFormat === 'png'
      ? await doc.embedPng(signatureBytes)
      : await doc.embedJpg(signatureBytes);

  const page = doc.getPage(placement.pageNumber - 1);
  const { width: pageWidth, height: pageHeight } = page.getSize();

  const clampedWidthRatio = Math.max(0.08, Math.min(0.75, placement.widthRatio));
  const drawWidth = pageWidth * clampedWidthRatio;
  const aspect = embedded.height / Math.max(1, embedded.width);
  const drawHeight = drawWidth * aspect;

  const rawX = placement.xRatio * pageWidth;
  const rawTopY = placement.yRatio * pageHeight;

  const clampedX = Math.max(0, Math.min(pageWidth - drawWidth, rawX));
  const clampedTopY = Math.max(0, Math.min(pageHeight - drawHeight, rawTopY));
  // Convert top-left web coordinates to bottom-left PDF coordinate system
  const pdfY = pageHeight - clampedTopY - drawHeight;

  page.drawImage(embedded, {
    x: clampedX,
    y: pdfY,
    width: drawWidth,
    height: drawHeight,
  });

  const savedBytes = await doc.save();
  const baseName = item.name.replace(/\.pdf$/i, '');

  return {
    bytes: savedBytes,
    fileName: `${baseName}_signed.pdf`,
    pageCount: doc.getPageCount(),
    size: savedBytes.byteLength,
  };
}

export async function protectPdfFile(
  item: PdfFileItem,
  userPassword: string,
  ownerPassword: string,
  permissions: ProtectPdfPermissions
): Promise<ProcessedPdfResult> {
  if (!userPassword) {
    throw new Error('Enter a document open password.');
  }

  const effectiveOwnerPassword = ownerPassword.trim() || `${userPassword}-owner`;

  try {
    const encryptedBytes = await encryptPDF(item.bytes, userPassword, {
      ownerPassword: effectiveOwnerPassword,
      allowPrinting: permissions.allowPrinting,
      allowCopying: permissions.allowCopying,
      allowExtraction: permissions.allowCopying,
      allowModifying: permissions.allowModifying,
      allowAnnotating: permissions.allowModifying,
      allowFillingForms: permissions.allowModifying,
      allowAssembly: permissions.allowModifying,
      allowHighQualityPrint: permissions.allowPrinting,
    });

    const baseName = item.name.replace(/\.pdf$/i, '');
    return {
      bytes: encryptedBytes,
      fileName: `${baseName}_protected.pdf`,
      pageCount: item.pageCount,
      size: encryptedBytes.byteLength,
    };
  } catch (err) {
    if (err instanceof AlreadyEncryptedError) {
      throw new Error('This PDF is already password-protected.');
    }
    if (err instanceof PasswordEncodingError) {
      throw new Error(
        'Password contains unsupported characters. Use standard ASCII/Latin characters and symbols.'
      );
    }
    throw new Error(
      err instanceof Error ? err.message : 'Failed to encrypt this PDF document.'
    );
  }
}

export async function buildSearchablePdfFromOcr(
  item: PdfFileItem,
  ocrPages: OcrPageResult[]
): Promise<{ result: ProcessedPdfResult; skippedNonLatinWords: number }> {
  const doc = await PDFDocument.load(item.bytes);
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const pages = doc.getPages();
  let skippedNonLatinWords = 0;

  for (const ocrPage of ocrPages) {
    const pdfPage = pages[ocrPage.pageNumber - 1];
    if (!pdfPage || ocrPage.canvasWidth <= 0 || ocrPage.canvasHeight <= 0) continue;

    const { width: pageWidth, height: pageHeight } = pdfPage.getSize();
    const scaleX = pageWidth / ocrPage.canvasWidth;
    const scaleY = pageHeight / ocrPage.canvasHeight;

    for (const word of ocrPage.words) {
      const clean = word.text.trim();
      if (!clean) continue;

      const boxHeightPt = Math.max(6, (word.y1 - word.y0) * scaleY);
      const xPt = word.x0 * scaleX;
      const yPt = Math.max(0, pageHeight - word.y1 * scaleY);

      try {
        // Verify WinAnsi compatibility before drawing invisible searchable text
        font.widthOfTextAtSize(clean, boxHeightPt);
        pdfPage.drawText(clean, {
          x: xPt,
          y: yPt,
          size: boxHeightPt,
          font,
          opacity: 0,
        });
      } catch {
        skippedNonLatinWords += 1;
      }
    }
  }

  const savedBytes = await doc.save();
  const baseName = item.name.replace(/\.pdf$/i, '');

  return {
    result: {
      bytes: savedBytes,
      fileName: `${baseName}_searchable_ocr.pdf`,
      pageCount: doc.getPageCount(),
      size: savedBytes.byteLength,
    },
    skippedNonLatinWords,
  };
}
