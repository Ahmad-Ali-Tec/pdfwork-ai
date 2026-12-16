import { useEffect, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Download,
  Info,
  Loader2,
  Minimize2,
  RotateCcw,
} from 'lucide-react';
import type { CompressionLevel, CompressionResult, PdfFileItem } from '../types/pdf';
import { formatFileSize, triggerPdfDownload, validateAndLoadPdf } from '../utils/pdfEngine';
import { compressPdfFile } from '../utils/pdfAdvanced';
import { DropZone } from './DropZone';

interface CompressPdfToolProps {
  initialFile: PdfFileItem | null;
  onFileLoaded?: (file: PdfFileItem) => void;
  onResetAll: () => void;
}

const LEVELS: Array<{
  id: CompressionLevel;
  title: string;
  detail: string;
}> = [
  { id: 'low', title: 'Low Compression', detail: 'High visual fidelity · ~84% JPEG quality' },
  { id: 'medium', title: 'Medium Compression', detail: 'Balanced size & clarity · ~64% quality' },
  { id: 'high', title: 'High Compression', detail: 'Maximum image reduction · ~42% quality' },
];

export function CompressPdfTool({
  initialFile,
  onFileLoaded,
  onResetAll,
}: CompressPdfToolProps) {
  const [fileItem, setFileItem] = useState<PdfFileItem | null>(initialFile);
  const [level, setLevel] = useState<CompressionLevel>('medium');
  const [rasterizePages, setRasterizePages] = useState(false);
  const [loadingFile, setLoadingFile] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [progress, setProgress] = useState<{ current: number; total: number } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<CompressionResult | null>(null);

  useEffect(() => {
    if (initialFile && initialFile.id !== fileItem?.id) {
      setFileItem(initialFile);
      setResult(null);
      setError(null);
    }
  }, [initialFile, fileItem?.id]);

  const handleFileSelected = async (selected: File[]) => {
    const file = selected[0];
    if (!file) return;

    setError(null);
    setResult(null);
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

  const handleCompress = async () => {
    if (!fileItem) return;
    setError(null);
    setResult(null);
    setProcessing(true);
    setProgress(null);

    try {
      const compressed = await compressPdfFile(fileItem, level, {
        rasterizePages,
        onProgress: (current, total) => setProgress({ current, total }),
      });
      setResult(compressed);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to compress this PDF.');
    } finally {
      setProcessing(false);
      setProgress(null);
    }
  };

  const handleReset = () => {
    setFileItem(null);
    setLevel('medium');
    setRasterizePages(false);
    setResult(null);
    setError(null);
    onResetAll();
  };

  return (
    <div className="space-y-6">
      {error && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-900"
        >
          <AlertCircle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" aria-hidden="true" />
          <div className="flex-1">
            <p className="font-semibold">Compression error</p>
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
          title="Select a PDF file to compress"
          subtitle="Optimize embedded JPEG images and PDF object streams locally in your browser with honest before-and-after file size metrics."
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
                {fileItem.pageCount} page{fileItem.pageCount === 1 ? '' : 's'} · Original size:{' '}
                <span className="font-semibold text-slate-800">
                  {formatFileSize(fileItem.size)}
                </span>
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

          <div>
            <span className="block text-sm font-medium text-slate-800 mb-2">
              Compression preset
            </span>
            <div className="grid gap-3 sm:grid-cols-3">
              {LEVELS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  disabled={processing}
                  onClick={() => {
                    setResult(null);
                    setLevel(opt.id);
                  }}
                  className={`rounded-xl border p-4 text-left transition-colors cursor-pointer ${
                    level === opt.id
                      ? 'border-blue-600 bg-blue-50/70 ring-1 ring-blue-600'
                      : 'border-slate-300 bg-white hover:bg-slate-50'
                  }`}
                >
                  <p className="font-display text-sm font-semibold text-slate-900">
                    {opt.title}
                  </p>
                  <p className="mt-1 text-xs text-slate-600">{opt.detail}</p>
                </button>
              ))}
            </div>
          </div>

          <label className="flex items-start gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4 cursor-pointer">
            <input
              type="checkbox"
              checked={rasterizePages}
              disabled={processing}
              onChange={(e) => {
                setResult(null);
                setRasterizePages(e.target.checked);
              }}
              className="mt-0.5 h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-600"
            />
            <div className="text-sm">
              <p className="font-medium text-slate-900">
                Flatten &amp; compress pages as images (for scanned PDFs)
              </p>
              <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">
                Leave unchecked to preserve selectable text while optimizing embedded JPEG images.
                Enable this only for heavy scanned documents where pages need full JPEG
                re-sampling.
              </p>
            </div>
          </label>

          {processing && progress && progress.total > 0 && (
            <div className="rounded-xl border border-blue-200 bg-blue-50/70 p-4 space-y-2">
              <div className="flex items-center gap-2 text-sm font-medium text-slate-800 tabular-nums">
                <Loader2 className="w-4 h-4 animate-spin text-blue-600" aria-hidden="true" />
                <span>
                  {rasterizePages
                    ? `Compressing page ${progress.current} of ${progress.total}...`
                    : `Optimizing embedded image ${progress.current} of ${progress.total}...`}
                </span>
              </div>
            </div>
          )}

          {result ? (
            <div className="space-y-4">
              <div className="grid gap-3 sm:grid-cols-3">
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                  <p className="text-xs text-slate-500">Original Size</p>
                  <p className="mt-1 font-mono text-lg font-semibold text-slate-900 tabular-nums">
                    {formatFileSize(result.originalSize)}
                  </p>
                </div>
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                  <p className="text-xs text-slate-500">Processed Size</p>
                  <p className="mt-1 font-mono text-lg font-semibold text-slate-900 tabular-nums">
                    {formatFileSize(result.processedSize)}
                  </p>
                </div>
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                  <p className="text-xs text-slate-500">Actual Reduction</p>
                  <p
                    className={`mt-1 font-mono text-lg font-semibold tabular-nums ${
                      result.didReduce ? 'text-emerald-700' : 'text-amber-700'
                    }`}
                  >
                    {result.didReduce
                      ? `${result.reductionPercent.toFixed(1)}% smaller`
                      : '0% (No reduction)'}
                  </p>
                </div>
              </div>

              {result.didReduce ? (
                <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="flex items-start gap-3">
                    <CheckCircle2
                      className="w-6 h-6 text-emerald-600 shrink-0 mt-0.5"
                      aria-hidden="true"
                    />
                    <div>
                      <p className="font-display font-semibold text-slate-900">
                        Compressed PDF Ready
                      </p>
                      <p className="text-sm text-slate-600 tabular-nums mt-0.5">
                        {result.fileName} · Saved{' '}
                        {formatFileSize(result.originalSize - result.processedSize)}
                        {result.optimizedImagesCount > 0
                          ? ` · ${result.optimizedImagesCount} ${
                              result.usedRasterize ? 'page' : 'image'
                            }${result.optimizedImagesCount === 1 ? '' : 's'} optimized`
                          : ''}
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => triggerPdfDownload(result.bytes, result.fileName)}
                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white hover:bg-blue-700 transition-colors whitespace-nowrap shrink-0 min-h-[44px] cursor-pointer"
                  >
                    <Download className="w-4 h-4" aria-hidden="true" />
                    <span>Download Compressed PDF</span>
                  </button>
                </div>
              ) : (
                <div
                  role="status"
                  className="rounded-xl border border-amber-200 bg-amber-50/80 p-5 flex items-start gap-3 text-sm text-amber-950"
                >
                  <Info className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" aria-hidden="true" />
                  <div className="space-y-1">
                    <p className="font-semibold">
                      File could not be compressed further in this mode
                    </p>
                    <p className="text-amber-900 leading-relaxed tabular-nums">
                      The processed output ({formatFileSize(result.processedSize)}) was not smaller
                      than your original PDF ({formatFileSize(result.originalSize)}), so your original
                      document is already smaller.
                      {!rasterizePages &&
                        ' If this is a scanned document, try enabling "Flatten & compress pages as images" or selecting High Compression.'}
                    </p>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-2">
              <p className="text-sm text-slate-500">
                Runs locally in browser memory · Original file is preserved.
              </p>

              <button
                type="button"
                disabled={processing}
                onClick={handleCompress}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-6 py-3 text-sm font-semibold text-white shadow-sm hover:bg-blue-700 disabled:bg-slate-300 disabled:text-slate-500 transition-colors whitespace-nowrap shrink-0 min-h-[44px] cursor-pointer"
              >
                {processing ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                    <span>Compressing PDF...</span>
                  </>
                ) : (
                  <>
                    <Minimize2 className="w-4 h-4" aria-hidden="true" />
                    <span>Compress PDF</span>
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
