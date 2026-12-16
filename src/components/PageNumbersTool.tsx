import { useEffect, useState } from 'react';
import type { PDFDocumentProxy } from 'pdfjs-dist';
import {
  AlertCircle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Download,
  Loader2,
  RotateCcw,
} from 'lucide-react';
import type {
  PageNumberFormat,
  PageNumberPosition,
  PdfFileItem,
  ProcessedPdfResult,
} from '../types/pdf';
import {
  addPageNumbersToPdf,
  formatFileSize,
  formatPageNumberLabel,
  triggerPdfDownload,
  validateAndLoadPdf,
} from '../utils/pdfEngine';
import { loadPdfJsDocument } from '../utils/pdfPreview';
import { DropZone } from './DropZone';
import { PdfPageThumbnail } from './PdfPageThumbnail';

interface PageNumbersToolProps {
  initialFile: PdfFileItem | null;
  onFileLoaded?: (file: PdfFileItem) => void;
  onResetAll: () => void;
}

const POSITION_OPTIONS: { label: string; value: PageNumberPosition }[] = [
  { label: 'Top Left', value: 'top-left' },
  { label: 'Top Center', value: 'top-center' },
  { label: 'Top Right', value: 'top-right' },
  { label: 'Bottom Left', value: 'bottom-left' },
  { label: 'Bottom Center', value: 'bottom-center' },
  { label: 'Bottom Right', value: 'bottom-right' },
];

const FORMAT_OPTIONS: { label: string; example: string; value: PageNumberFormat }[] = [
  { label: 'Number only', example: '1, 2, 3', value: 'number' },
  { label: 'Page N', example: 'Page 1', value: 'page-n' },
  { label: 'N / Total', example: '1 / 10', value: 'n-of-total' },
  { label: 'Page N of Total', example: 'Page 1 of 10', value: 'page-n-of-total' },
];

export function PageNumbersTool({
  initialFile,
  onFileLoaded,
  onResetAll,
}: PageNumbersToolProps) {
  const [fileItem, setFileItem] = useState<PdfFileItem | null>(initialFile);
  const [pdfDoc, setPdfDoc] = useState<PDFDocumentProxy | null>(null);
  const [previewPage, setPreviewPage] = useState(1);

  const [position, setPosition] = useState<PageNumberPosition>('bottom-center');
  const [startNumber, setStartNumber] = useState<number>(1);
  const [format, setFormat] = useState<PageNumberFormat>('page-n-of-total');
  const [fontSize, setFontSize] = useState<number>(12);

  const [loadingFile, setLoadingFile] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<ProcessedPdfResult | null>(null);

  useEffect(() => {
    if (initialFile && initialFile.id !== fileItem?.id) {
      setFileItem(initialFile);
      setPreviewPage(1);
      setResult(null);
      setError(null);
    }
  }, [initialFile, fileItem?.id]);

  useEffect(() => {
    let active = true;
    let loadedDoc: PDFDocumentProxy | null = null;

    if (!fileItem) {
      setPdfDoc(null);
      return;
    }

    loadPdfJsDocument(fileItem.bytes)
      .then((doc) => {
        if (active) {
          loadedDoc = doc;
          setPdfDoc(doc);
        } else {
          void doc.loadingTask.destroy();
        }
      })
      .catch(() => {
        if (active) setPdfDoc(null);
      });

    return () => {
      active = false;
      if (loadedDoc) {
        void loadedDoc.loadingTask.destroy();
      }
    };
  }, [fileItem]);

  const handleFileSelected = async (selected: File[]) => {
    const file = selected[0];
    if (!file) return;

    setError(null);
    setResult(null);
    setLoadingFile(true);
    try {
      const item = await validateAndLoadPdf(file);
      setFileItem(item);
      setPreviewPage(1);
      onFileLoaded?.(item);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load the selected PDF.');
    } finally {
      setLoadingFile(false);
    }
  };

  const handleApplyPageNumbers = async () => {
    if (!fileItem) return;
    if (!Number.isFinite(startNumber) || startNumber < 1) {
      setError('Starting number must be 1 or greater.');
      return;
    }

    setError(null);
    setProcessing(true);
    try {
      const numbered = await addPageNumbersToPdf(fileItem, {
        position,
        startNumber,
        format,
        fontSize,
      });
      setResult(numbered);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to add page numbers.');
    } finally {
      setProcessing(false);
    }
  };

  const handleReset = () => {
    setFileItem(null);
    setPdfDoc(null);
    setPreviewPage(1);
    setResult(null);
    setError(null);
    onResetAll();
  };

  const safeStart = Math.max(1, Math.floor(startNumber || 1));
  const totalDisplay = fileItem ? safeStart + fileItem.pageCount - 1 : safeStart;
  const previewLabel = formatPageNumberLabel(
    safeStart + previewPage - 1,
    totalDisplay,
    format
  );

  const getOverlayAlignment = (pos: PageNumberPosition) => {
    const vertical = pos.startsWith('top') ? 'items-start pt-2.5' : 'items-end pb-2.5';
    const horizontal = pos.endsWith('left')
      ? 'justify-start pl-3'
      : pos.endsWith('right')
      ? 'justify-end pr-3'
      : 'justify-center';
    return `${vertical} ${horizontal}`;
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
            <p className="font-semibold">Unable to add page numbers</p>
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
          title="Select a PDF file to add page numbers"
          subtitle="Upload one PDF and choose page number position, starting number, and numbering format with live preview."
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

          <div className="grid gap-8 lg:grid-cols-[1.15fr_0.85fr] items-start">
            <div className="space-y-5">
              <div>
                <span className="block text-sm font-medium text-slate-800 mb-2">
                  Position on page
                </span>
                <div className="grid grid-cols-3 gap-2">
                  {POSITION_OPTIONS.map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => {
                        setResult(null);
                        setPosition(opt.value);
                      }}
                      className={`rounded-xl border px-3 py-2 text-xs sm:text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        position === opt.value
                          ? 'border-blue-600 bg-blue-50 text-blue-700 ring-1 ring-blue-600'
                          : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="page-number-start"
                    className="block text-sm font-medium text-slate-800 mb-1.5"
                  >
                    Starting number
                  </label>
                  <input
                    id="page-number-start"
                    type="number"
                    min={1}
                    max={99999}
                    value={startNumber}
                    onChange={(e) => {
                      setResult(null);
                      const val = Number(e.target.value);
                      setStartNumber(Number.isNaN(val) ? 1 : val);
                    }}
                    className="w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-mono tabular-nums text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                  />
                </div>

                <div>
                  <span className="block text-sm font-medium text-slate-800 mb-1.5">
                    Font size
                  </span>
                  <div className="grid grid-cols-3 gap-2">
                    {[10, 12, 14].map((sz) => (
                      <button
                        key={sz}
                        type="button"
                        onClick={() => {
                          setResult(null);
                          setFontSize(sz);
                        }}
                        className={`rounded-xl border px-3 py-2.5 text-xs sm:text-sm font-mono tabular-nums transition-colors cursor-pointer ${
                          fontSize === sz
                            ? 'border-blue-600 bg-blue-50 text-blue-700 ring-1 ring-blue-600 font-semibold'
                            : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        {sz} pt
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div>
                <span className="block text-sm font-medium text-slate-800 mb-2">
                  Numbering format
                </span>
                <div className="grid gap-2 sm:grid-cols-2">
                  {FORMAT_OPTIONS.map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => {
                        setResult(null);
                        setFormat(opt.value);
                      }}
                      className={`flex items-center justify-between rounded-xl border px-3.5 py-2.5 text-left transition-colors cursor-pointer ${
                        format === opt.value
                          ? 'border-blue-600 bg-blue-50 text-blue-800 ring-1 ring-blue-600'
                          : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      <span className="text-xs sm:text-sm font-medium">{opt.label}</span>
                      <span className="text-xs font-mono text-slate-500">{opt.example}</span>
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Live Preview */}
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-slate-600">
                  Live page number preview
                </span>
                {fileItem.pageCount > 1 && (
                  <div className="flex items-center gap-1.5 text-xs text-slate-600 tabular-nums">
                    <button
                      type="button"
                      disabled={previewPage <= 1}
                      onClick={() => setPreviewPage((p) => Math.max(1, p - 1))}
                      aria-label="Previous preview page"
                      className="inline-flex items-center justify-center w-7 h-7 rounded-md border border-slate-200 bg-white hover:bg-slate-100 disabled:opacity-40 cursor-pointer"
                    >
                      <ChevronLeft className="w-3.5 h-3.5" />
                    </button>
                    <span>
                      Page {previewPage} / {fileItem.pageCount}
                    </span>
                    <button
                      type="button"
                      disabled={previewPage >= fileItem.pageCount}
                      onClick={() => setPreviewPage((p) => Math.min(fileItem.pageCount, p + 1))}
                      aria-label="Next preview page"
                      className="inline-flex items-center justify-center w-7 h-7 rounded-md border border-slate-200 bg-white hover:bg-slate-100 disabled:opacity-40 cursor-pointer"
                    >
                      <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}
              </div>

              <div className="relative mx-auto max-w-[260px] rounded-lg border border-slate-200 bg-white overflow-hidden">
                <PdfPageThumbnail
                  pdfDoc={pdfDoc}
                  pageNumber={previewPage}
                  width={260}
                  className="w-full aspect-[3/4]"
                />
                <div
                  aria-hidden="true"
                  className={`pointer-events-none absolute inset-0 flex ${getOverlayAlignment(
                    position
                  )}`}
                >
                  <span className="rounded bg-white/85 px-1.5 py-0.5 text-[11px] font-mono font-semibold text-slate-800 shadow-xs">
                    {previewLabel}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {result ? (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-start gap-3">
                <CheckCircle2
                  className="w-6 h-6 text-emerald-600 shrink-0 mt-0.5"
                  aria-hidden="true"
                />
                <div>
                  <p className="font-display font-semibold text-slate-900">
                    Numbered PDF Ready
                  </p>
                  <p className="text-sm text-slate-600 tabular-nums mt-0.5">
                    {result.fileName} · {result.pageCount} page
                    {result.pageCount === 1 ? '' : 's'} · {formatFileSize(result.size)}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => triggerPdfDownload(result.bytes, result.fileName)}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white hover:bg-blue-700 transition-colors whitespace-nowrap shrink-0 min-h-[44px] cursor-pointer"
              >
                <Download className="w-4 h-4" aria-hidden="true" />
                <span>Download Numbered PDF</span>
              </button>
            </div>
          ) : (
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-2">
              <p className="text-sm text-slate-500 tabular-nums">
                Numbering {fileItem.pageCount} page{fileItem.pageCount === 1 ? '' : 's'} starting
                at {safeStart}.
              </p>

              <button
                type="button"
                disabled={processing}
                onClick={handleApplyPageNumbers}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-6 py-3 text-sm font-semibold text-white shadow-sm hover:bg-blue-700 disabled:bg-slate-300 disabled:text-slate-500 transition-colors whitespace-nowrap shrink-0 min-h-[44px] cursor-pointer"
              >
                {processing ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                    <span>Adding Page Numbers...</span>
                  </>
                ) : (
                  <span>Add Page Numbers to PDF</span>
                )}
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
