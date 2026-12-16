import { useEffect, useRef, useState } from 'react';
import JSZip from 'jszip';
import {
  AlertCircle,
  Archive,
  CheckCircle2,
  Download,
  Image as ImageIcon,
  Loader2,
  RotateCcw,
} from 'lucide-react';
import type { PdfFileItem, RenderedJpgPage } from '../types/pdf';
import {
  formatFileSize,
  triggerBlobDownload,
  validateAndLoadPdf,
} from '../utils/pdfEngine';
import { renderPdfToJpgImages } from '../utils/pdfPreview';
import { DropZone } from './DropZone';

interface PdfToJpgToolProps {
  initialFile: PdfFileItem | null;
  onFileLoaded?: (file: PdfFileItem) => void;
  onResetAll: () => void;
}

const QUALITY_OPTIONS = [
  { label: 'Compact (65%)', value: 0.65 },
  { label: 'High (85%)', value: 0.85 },
  { label: 'Maximum (95%)', value: 0.95 },
];

const SCALE_OPTIONS = [
  { label: 'Standard (1x)', value: 1 },
  { label: 'Crisp (1.5x)', value: 1.5 },
  { label: 'High-Res (2x)', value: 2 },
];

export function PdfToJpgTool({
  initialFile,
  onFileLoaded,
  onResetAll,
}: PdfToJpgToolProps) {
  const [fileItem, setFileItem] = useState<PdfFileItem | null>(initialFile);
  const [quality, setQuality] = useState<number>(0.85);
  const [scale, setScale] = useState<number>(1.5);
  const [loadingFile, setLoadingFile] = useState(false);
  const [converting, setConverting] = useState(false);
  const [zipping, setZipping] = useState(false);
  const [progress, setProgress] = useState<{ current: number; total: number } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [images, setImages] = useState<RenderedJpgPage[]>([]);
  const abortRef = useRef<AbortController | null>(null);
  const imagesRef = useRef<RenderedJpgPage[]>([]);

  const revokeImages = (list: RenderedJpgPage[]) => {
    for (const img of list) {
      if (img.previewUrl) {
        URL.revokeObjectURL(img.previewUrl);
      }
    }
  };

  useEffect(() => {
    imagesRef.current = images;
  }, [images]);

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
      revokeImages(imagesRef.current);
    };
  }, []);

  useEffect(() => {
    if (initialFile && initialFile.id !== fileItem?.id) {
      revokeImages(imagesRef.current);
      setFileItem(initialFile);
      setImages([]);
      setProgress(null);
      setError(null);
    }
  }, [initialFile, fileItem?.id]);

  const handleFileSelected = async (selected: File[]) => {
    const file = selected[0];
    if (!file) return;

    setError(null);
    revokeImages(imagesRef.current);
    setImages([]);
    setProgress(null);
    setLoadingFile(true);
    try {
      const item = await validateAndLoadPdf(file);
      setFileItem(item);
      onFileLoaded?.(item);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load the selected PDF.');
    } finally {
      setLoadingFile(false);
    }
  };

  const handleConvert = async () => {
    if (!fileItem) return;
    setError(null);
    revokeImages(imagesRef.current);
    setImages([]);
    setConverting(true);
    setProgress({ current: 0, total: fileItem.pageCount });

    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const rendered = await renderPdfToJpgImages(fileItem.bytes, fileItem.name, {
        scale,
        quality,
        signal: controller.signal,
        onProgress: (current, total) => setProgress({ current, total }),
      });
      if (!controller.signal.aborted) {
        setImages(rendered);
      } else {
        revokeImages(rendered);
      }
    } catch (err) {
      if (!controller.signal.aborted) {
        setError(
          err instanceof Error ? err.message : 'Failed to convert PDF pages to JPG images.'
        );
      }
    } finally {
      setConverting(false);
      setProgress(null);
      abortRef.current = null;
    }
  };

  const handleDownloadZip = async () => {
    if (images.length === 0 || !fileItem) return;
    setZipping(true);
    setError(null);
    try {
      const zip = new JSZip();
      for (const img of images) {
        zip.file(img.fileName, img.blob);
      }
      const zipBlob = await zip.generateAsync({ type: 'blob' });
      const baseName = fileItem.name.replace(/\.pdf$/i, '');
      triggerBlobDownload(zipBlob, `${baseName}_jpg_pages.zip`);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Failed to create ZIP archive of JPG pages.'
      );
    } finally {
      setZipping(false);
    }
  };

  const handleReset = () => {
    abortRef.current?.abort();
    revokeImages(imagesRef.current);
    setFileItem(null);
    setImages([]);
    setProgress(null);
    setError(null);
    onResetAll();
  };

  const progressPct =
    progress && progress.total > 0
      ? Math.round((progress.current / progress.total) * 100)
      : 0;

  return (
    <div className="space-y-6">
      {error && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-900"
        >
          <AlertCircle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" aria-hidden="true" />
          <div className="flex-1">
            <p className="font-semibold">Unable to convert PDF</p>
            <p className="mt-0.5 text-red-800">{error}</p>
          </div>
          <button
            type="button"
            onClick={() => setError(null)}
            className="text-xs font-medium text-red-700 hover:text-red-900 underline whitespace-nowrap shrink-0 cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      {!fileItem ? (
        <DropZone
          multiple={false}
          isLoading={loadingFile}
          title="Select a PDF file to convert to JPG"
          subtitle="Render every PDF page locally as a JPG image with customizable resolution and quality. Download individually or as a ZIP archive."
          buttonLabel="Choose PDF File"
          onFilesSelected={handleFileSelected}
        />
      ) : (
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-4">
            <div className="min-w-0">
              <h3 className="font-display text-lg font-semibold text-slate-900 truncate">
                {fileItem.name}
              </h3>
              <p className="text-sm text-slate-600 tabular-nums mt-0.5">
                {fileItem.pageCount} page{fileItem.pageCount === 1 ? '' : 's'} ·{' '}
                {formatFileSize(fileItem.size)}
              </p>
            </div>

            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 min-h-[42px] cursor-pointer self-start sm:self-auto"
            >
              <RotateCcw className="w-4 h-4" aria-hidden="true" />
              <span>Reset</span>
            </button>
          </div>

          <div className="grid gap-6 md:grid-cols-2">
            <div>
              <span className="block text-sm font-medium text-slate-800 mb-2">
                JPG Quality
              </span>
              <div className="grid grid-cols-3 gap-2">
                {QUALITY_OPTIONS.map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    disabled={converting}
                    onClick={() => {
                      revokeImages(imagesRef.current);
                      setImages([]);
                      setQuality(opt.value);
                    }}
                    className={`rounded-xl border px-3 py-2.5 text-xs sm:text-sm font-medium transition-colors whitespace-nowrap shrink-0 min-h-[42px] cursor-pointer ${
                      quality === opt.value
                        ? 'border-blue-600 bg-blue-50 text-blue-700 ring-1 ring-blue-600'
                        : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <span className="block text-sm font-medium text-slate-800 mb-2">
                Output Resolution
              </span>
              <div className="grid grid-cols-3 gap-2">
                {SCALE_OPTIONS.map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    disabled={converting}
                    onClick={() => {
                      revokeImages(imagesRef.current);
                      setImages([]);
                      setScale(opt.value);
                    }}
                    className={`rounded-xl border px-3 py-2.5 text-xs sm:text-sm font-medium transition-colors whitespace-nowrap shrink-0 min-h-[42px] cursor-pointer ${
                      scale === opt.value
                        ? 'border-blue-600 bg-blue-50 text-blue-700 ring-1 ring-blue-600'
                        : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {converting && progress && (
            <div className="rounded-xl border border-blue-200 bg-blue-50/70 p-4 space-y-2.5">
              <div className="flex items-center justify-between gap-4 text-sm">
                <span className="font-medium text-slate-800 flex items-center gap-2">
                  <Loader2 className="w-4 h-4 animate-spin text-blue-600" aria-hidden="true" />
                  <span className="tabular-nums">
                    Rendering page {progress.current} of {progress.total}...
                  </span>
                </span>
                <button
                  type="button"
                  onClick={() => abortRef.current?.abort()}
                  className="text-xs font-semibold text-blue-700 hover:text-blue-900 underline cursor-pointer"
                >
                  Cancel
                </button>
              </div>
              <div className="h-2 w-full rounded-full bg-blue-100 overflow-hidden">
                <div
                  className="h-full bg-blue-600 transition-all duration-150"
                  style={{ width: `${progressPct}%` }}
                />
              </div>
            </div>
          )}

          {images.length > 0 ? (
            <div className="space-y-5">
              <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-start gap-3">
                  <CheckCircle2
                    className="w-6 h-6 text-emerald-600 shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
                  <div>
                    <p className="font-display font-semibold text-slate-900">
                      {images.length} JPG Image{images.length === 1 ? '' : 's'} Ready
                    </p>
                    <p className="text-sm text-slate-600 tabular-nums mt-0.5">
                      Total size:{' '}
                      {formatFileSize(images.reduce((sum, item) => sum + item.size, 0))}
                    </p>
                  </div>
                </div>

                {images.length > 1 ? (
                  <button
                    type="button"
                    disabled={zipping}
                    onClick={handleDownloadZip}
                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 min-h-[44px] cursor-pointer"
                  >
                    {zipping ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                        <span>Packaging ZIP...</span>
                      </>
                    ) : (
                      <>
                        <Archive className="w-4 h-4" aria-hidden="true" />
                        <span>Download All as ZIP</span>
                      </>
                    )}
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => triggerBlobDownload(images[0].blob, images[0].fileName)}
                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white hover:bg-blue-700 transition-colors whitespace-nowrap shrink-0 min-h-[44px] cursor-pointer"
                  >
                    <Download className="w-4 h-4" aria-hidden="true" />
                    <span>Download JPG</span>
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 max-h-[460px] overflow-y-auto p-1">
                {images.map((img) => (
                  <div
                    key={img.pageNumber}
                    className="rounded-xl border border-slate-200 bg-white p-3 flex flex-col justify-between gap-3"
                  >
                    <div>
                      <div className="aspect-[3/4] w-full rounded-lg bg-slate-100 border border-slate-200 overflow-hidden flex items-center justify-center p-1">
                        <img
                          src={img.previewUrl}
                          alt={`Page ${img.pageNumber} JPG preview`}
                          className="max-w-full max-h-full object-contain"
                        />
                      </div>
                      <p className="mt-2.5 text-xs font-medium text-slate-900 truncate">
                        {img.fileName}
                      </p>
                      <p className="text-[11px] text-slate-500 tabular-nums mt-0.5">
                        {img.width} × {img.height} px · {formatFileSize(img.size)}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => triggerBlobDownload(img.blob, img.fileName)}
                      className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5 text-blue-600" aria-hidden="true" />
                      <span>Download JPG</span>
                    </button>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-2">
              <p className="text-sm text-slate-500 tabular-nums">
                Ready to render {fileItem.pageCount} page
                {fileItem.pageCount === 1 ? '' : 's'} to JPG images.
              </p>

              <button
                type="button"
                disabled={converting}
                onClick={handleConvert}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-6 py-3 text-sm font-semibold text-white shadow-sm hover:bg-blue-700 disabled:bg-slate-300 disabled:text-slate-500 transition-colors whitespace-nowrap shrink-0 min-h-[44px] cursor-pointer"
              >
                {converting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                    <span>Converting...</span>
                  </>
                ) : (
                  <>
                    <ImageIcon className="w-4 h-4" aria-hidden="true" />
                    <span>Convert PDF to JPG</span>
                  </>
                )}
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
