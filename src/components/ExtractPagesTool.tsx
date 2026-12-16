import { useEffect, useMemo, useState } from 'react';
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
import type { PdfFileItem, ProcessedPdfResult } from '../types/pdf';
import {
  formatFileSize,
  formatPagesToRangeString,
  parsePageRanges,
  splitPdfFile,
  triggerPdfDownload,
  validateAndLoadPdf,
} from '../utils/pdfEngine';
import { loadPdfJsDocument } from '../utils/pdfPreview';
import { DropZone } from './DropZone';
import { PdfPageThumbnail } from './PdfPageThumbnail';

interface ExtractPagesToolProps {
  initialFile: PdfFileItem | null;
  onFileLoaded?: (file: PdfFileItem) => void;
  onResetAll: () => void;
}

const PAGES_PER_VIEW = 48;

export function ExtractPagesTool({
  initialFile,
  onFileLoaded,
  onResetAll,
}: ExtractPagesToolProps) {
  const [fileItem, setFileItem] = useState<PdfFileItem | null>(initialFile);
  const [pdfDoc, setPdfDoc] = useState<PDFDocumentProxy | null>(null);
  const [rangeInput, setRangeInput] = useState(
    initialFile ? (initialFile.pageCount > 1 ? `1-${initialFile.pageCount}` : '1') : ''
  );
  const [viewPage, setViewPage] = useState(0);
  const [loadingFile, setLoadingFile] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<ProcessedPdfResult | null>(null);

  useEffect(() => {
    if (initialFile && initialFile.id !== fileItem?.id) {
      setFileItem(initialFile);
      setRangeInput(initialFile.pageCount > 1 ? `1-${initialFile.pageCount}` : '1');
      setViewPage(0);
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

  const parsedRange = useMemo(() => {
    if (!fileItem) return { pages: [] as number[], error: undefined };
    return parsePageRanges(rangeInput, fileItem.pageCount);
  }, [fileItem, rangeInput]);

  const selectedSet = useMemo(() => new Set(parsedRange.pages), [parsedRange.pages]);

  const handleFileSelected = async (selected: File[]) => {
    const file = selected[0];
    if (!file) return;

    setError(null);
    setResult(null);
    setLoadingFile(true);
    try {
      const item = await validateAndLoadPdf(file);
      setFileItem(item);
      setRangeInput('1');
      setViewPage(0);
      onFileLoaded?.(item);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load the selected PDF.');
    } finally {
      setLoadingFile(false);
    }
  };

  const togglePage = (pageNum: number) => {
    if (!fileItem) return;
    setResult(null);
    const current = parsePageRanges(rangeInput, fileItem.pageCount).pages;
    const exists = current.includes(pageNum);
    const updated = exists
      ? current.filter((p) => p !== pageNum)
      : [...current, pageNum].sort((a, b) => a - b);
    setRangeInput(formatPagesToRangeString(updated));
  };

  const setPresetPages = (pages: number[]) => {
    setResult(null);
    setRangeInput(formatPagesToRangeString(pages));
  };

  const handleExtract = async () => {
    if (!fileItem) return;
    if (parsedRange.error || parsedRange.pages.length === 0) {
      setError(parsedRange.error ?? 'Select at least one page to extract.');
      return;
    }

    setError(null);
    setProcessing(true);
    try {
      const extracted = await splitPdfFile(fileItem, parsedRange.pages);
      setResult(extracted);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to extract pages from this PDF.');
    } finally {
      setProcessing(false);
    }
  };

  const handleReset = () => {
    setFileItem(null);
    setPdfDoc(null);
    setRangeInput('');
    setViewPage(0);
    setResult(null);
    setError(null);
    onResetAll();
  };

  const totalViews = fileItem ? Math.ceil(fileItem.pageCount / PAGES_PER_VIEW) : 0;
  const startPage = viewPage * PAGES_PER_VIEW + 1;
  const endPage = fileItem ? Math.min(fileItem.pageCount, (viewPage + 1) * PAGES_PER_VIEW) : 0;

  return (
    <div className="space-y-6">
      {error && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-900"
        >
          <AlertCircle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" aria-hidden="true" />
          <div className="flex-1">
            <p className="font-semibold">Unable to extract pages</p>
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
          title="Select a PDF file to extract pages"
          subtitle="Upload one PDF, pick individual page thumbnails or enter page ranges, and export only the selected pages."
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

          <div className="grid gap-4 lg:grid-cols-[1fr_auto] items-end">
            <div>
              <label
                htmlFor="extract-page-range"
                className="block text-sm font-medium text-slate-800 mb-1.5"
              >
                Pages to extract (1–{fileItem.pageCount})
              </label>
              <input
                id="extract-page-range"
                type="text"
                value={rangeInput}
                onChange={(e) => {
                  setResult(null);
                  setRangeInput(e.target.value);
                }}
                placeholder="e.g. 1-3, 5, 8-10"
                className="w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-mono text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
              />
              {parsedRange.error && rangeInput.trim().length > 0 ? (
                <p className="mt-1.5 text-xs text-red-600">{parsedRange.error}</p>
              ) : (
                <p className="mt-1.5 text-xs text-slate-500 tabular-nums">
                  {parsedRange.pages.length} page
                  {parsedRange.pages.length === 1 ? '' : 's'} selected for extraction
                </p>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  setPresetPages(Array.from({ length: fileItem.pageCount }, (_, i) => i + 1))
                }
                className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 whitespace-nowrap shrink-0 cursor-pointer"
              >
                All Pages
              </button>
              <button
                type="button"
                onClick={() =>
                  setPresetPages(
                    Array.from({ length: fileItem.pageCount }, (_, i) => i + 1).filter(
                      (p) => p % 2 === 1
                    )
                  )
                }
                className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 whitespace-nowrap shrink-0 cursor-pointer"
              >
                Odd Pages
              </button>
              <button
                type="button"
                onClick={() =>
                  setPresetPages(
                    Array.from({ length: fileItem.pageCount }, (_, i) => i + 1).filter(
                      (p) => p % 2 === 0
                    )
                  )
                }
                className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 whitespace-nowrap shrink-0 cursor-pointer"
              >
                Even Pages
              </button>
              <button
                type="button"
                onClick={() => {
                  setResult(null);
                  setRangeInput('');
                }}
                className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 whitespace-nowrap shrink-0 cursor-pointer"
              >
                Clear
              </button>
            </div>
          </div>

          <div>
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <span className="text-xs font-medium text-slate-500">
                Click any page preview to include or exclude it
              </span>
              {totalViews > 1 && (
                <div className="flex items-center gap-2 text-xs text-slate-600 tabular-nums">
                  <button
                    type="button"
                    disabled={viewPage === 0}
                    onClick={() => setViewPage((v) => Math.max(0, v - 1))}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
                  >
                    <ChevronLeft className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Prev</span>
                  </button>
                  <span>
                    Pages {startPage}–{endPage} of {fileItem.pageCount}
                  </span>
                  <button
                    type="button"
                    disabled={viewPage >= totalViews - 1}
                    onClick={() => setViewPage((v) => Math.min(totalViews - 1, v + 1))}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
                  >
                    <span>Next</span>
                    <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </div>
              )}
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 gap-3 max-h-[420px] overflow-y-auto p-1">
              {Array.from({ length: endPage - startPage + 1 }, (_, i) => startPage + i).map(
                (pageNum) => {
                  const isSelected = selectedSet.has(pageNum);
                  return (
                    <button
                      key={pageNum}
                      type="button"
                      onClick={() => togglePage(pageNum)}
                      aria-pressed={isSelected}
                      className={`flex flex-col items-center rounded-xl border p-2 text-left transition-colors cursor-pointer ${
                        isSelected
                          ? 'border-blue-600 bg-blue-50/70 ring-1 ring-blue-600'
                          : 'border-slate-200 bg-white hover:border-slate-300'
                      }`}
                    >
                      <PdfPageThumbnail
                        pdfDoc={pdfDoc}
                        pageNumber={pageNum}
                        width={130}
                        className="w-full aspect-[3/4] rounded-md border border-slate-200"
                      />
                      <span
                        className={`mt-2 text-xs font-mono tabular-nums ${
                          isSelected ? 'font-semibold text-blue-700' : 'text-slate-600'
                        }`}
                      >
                        Page {pageNum}
                      </span>
                    </button>
                  );
                }
              )}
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
                    Extracted PDF Ready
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
                <span>Download Extracted PDF</span>
              </button>
            </div>
          ) : (
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-2">
              <p className="text-sm text-slate-500 tabular-nums">
                {parsedRange.pages.length > 0
                  ? `Extracting ${parsedRange.pages.length} page${
                      parsedRange.pages.length === 1 ? '' : 's'
                    } into a new PDF.`
                  : 'Select at least one page to extract.'}
              </p>

              <button
                type="button"
                disabled={Boolean(parsedRange.error) || parsedRange.pages.length === 0 || processing}
                onClick={handleExtract}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-6 py-3 text-sm font-semibold text-white shadow-sm hover:bg-blue-700 disabled:bg-slate-300 disabled:text-slate-500 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0 min-h-[44px] cursor-pointer"
              >
                {processing ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                    <span>Extracting Pages...</span>
                  </>
                ) : (
                  <span>Extract Selected Pages</span>
                )}
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
