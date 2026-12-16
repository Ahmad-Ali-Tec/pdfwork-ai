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
  Trash2,
} from 'lucide-react';
import type { PdfFileItem, ProcessedPdfResult } from '../types/pdf';
import {
  deletePagesFromPdf,
  formatFileSize,
  formatPagesToRangeString,
  parsePageRanges,
  triggerPdfDownload,
  validateAndLoadPdf,
} from '../utils/pdfEngine';
import { loadPdfJsDocument } from '../utils/pdfPreview';
import { DropZone } from './DropZone';
import { PdfPageThumbnail } from './PdfPageThumbnail';

interface DeletePagesToolProps {
  initialFile: PdfFileItem | null;
  onFileLoaded?: (file: PdfFileItem) => void;
  onResetAll: () => void;
}

const PAGES_PER_VIEW = 48;

export function DeletePagesTool({
  initialFile,
  onFileLoaded,
  onResetAll,
}: DeletePagesToolProps) {
  const [fileItem, setFileItem] = useState<PdfFileItem | null>(initialFile);
  const [pdfDoc, setPdfDoc] = useState<PDFDocumentProxy | null>(null);
  const [selectedToDelete, setSelectedToDelete] = useState<number[]>([]);
  const [rangeInput, setRangeInput] = useState('');
  const [viewPage, setViewPage] = useState(0);
  const [loadingFile, setLoadingFile] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<ProcessedPdfResult | null>(null);

  useEffect(() => {
    if (initialFile && initialFile.id !== fileItem?.id) {
      setFileItem(initialFile);
      setSelectedToDelete([]);
      setRangeInput('');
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

  const deleteSet = useMemo(() => new Set(selectedToDelete), [selectedToDelete]);

  const rangeParseError = useMemo(() => {
    if (!fileItem || !rangeInput.trim()) return undefined;
    return parsePageRanges(rangeInput, fileItem.pageCount).error;
  }, [fileItem, rangeInput]);

  const handleFileSelected = async (selected: File[]) => {
    const file = selected[0];
    if (!file) return;

    setError(null);
    setResult(null);
    setLoadingFile(true);
    try {
      const item = await validateAndLoadPdf(file);
      setFileItem(item);
      setSelectedToDelete([]);
      setRangeInput('');
      setViewPage(0);
      onFileLoaded?.(item);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load the selected PDF.');
    } finally {
      setLoadingFile(false);
    }
  };

  const togglePage = (pageNum: number) => {
    setResult(null);
    setError(null);
    setSelectedToDelete((prev) => {
      const next = prev.includes(pageNum)
        ? prev.filter((p) => p !== pageNum)
        : [...prev, pageNum].sort((a, b) => a - b);
      setRangeInput(formatPagesToRangeString(next));
      return next;
    });
  };

  const handleRangeChange = (val: string) => {
    setResult(null);
    setError(null);
    setRangeInput(val);
    if (!fileItem) return;
    if (!val.trim()) {
      setSelectedToDelete([]);
      return;
    }
    const parsed = parsePageRanges(val, fileItem.pageCount);
    if (!parsed.error) {
      setSelectedToDelete(parsed.pages);
    }
  };

  const handleDelete = async () => {
    if (!fileItem) return;
    if (rangeParseError) {
      setError(rangeParseError);
      return;
    }
    if (selectedToDelete.length === 0) {
      setError('Select at least one page to remove.');
      return;
    }
    if (selectedToDelete.length >= fileItem.pageCount) {
      setError('You cannot delete all pages. Leave at least one page in the document.');
      return;
    }

    setError(null);
    setProcessing(true);
    try {
      const updated = await deletePagesFromPdf(fileItem, selectedToDelete);
      setResult(updated);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to remove pages from this PDF.');
    } finally {
      setProcessing(false);
    }
  };

  const handleReset = () => {
    setFileItem(null);
    setPdfDoc(null);
    setSelectedToDelete([]);
    setRangeInput('');
    setViewPage(0);
    setResult(null);
    setError(null);
    onResetAll();
  };

  const totalViews = fileItem ? Math.ceil(fileItem.pageCount / PAGES_PER_VIEW) : 0;
  const startPage = viewPage * PAGES_PER_VIEW + 1;
  const endPage = fileItem ? Math.min(fileItem.pageCount, (viewPage + 1) * PAGES_PER_VIEW) : 0;
  const remainingCount = fileItem ? fileItem.pageCount - selectedToDelete.length : 0;

  return (
    <div className="space-y-6">
      {error && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-900"
        >
          <AlertCircle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" aria-hidden="true" />
          <div className="flex-1">
            <p className="font-semibold">Unable to delete pages</p>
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
          title="Select a PDF file to delete pages"
          subtitle="Upload a PDF document, click any page thumbnails you want to remove, and download the cleaned PDF."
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
                {formatFileSize(fileItem.size)} ·{' '}
                <span className="font-medium text-slate-800">
                  {selectedToDelete.length} marked for deletion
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

          <div className="grid gap-4 lg:grid-cols-[1fr_auto] items-end">
            <div>
              <label
                htmlFor="delete-page-range"
                className="block text-sm font-medium text-slate-800 mb-1.5"
              >
                Pages to delete (click thumbnails or enter ranges, 1–{fileItem.pageCount})
              </label>
              <input
                id="delete-page-range"
                type="text"
                value={rangeInput}
                onChange={(e) => handleRangeChange(e.target.value)}
                placeholder="e.g. 2, 4-6"
                className="w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-mono text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
              />
              {rangeParseError ? (
                <p className="mt-1.5 text-xs text-red-600">{rangeParseError}</p>
              ) : (
                <p className="mt-1.5 text-xs text-slate-500 tabular-nums">
                  {remainingCount} page{remainingCount === 1 ? '' : 's'} will remain in the output
                  PDF
                </p>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  const odd = Array.from({ length: fileItem.pageCount }, (_, i) => i + 1).filter(
                    (p) => p % 2 === 1
                  );
                  setSelectedToDelete(odd);
                  setRangeInput(formatPagesToRangeString(odd));
                  setResult(null);
                }}
                className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 whitespace-nowrap shrink-0 cursor-pointer"
              >
                Select Odd
              </button>
              <button
                type="button"
                onClick={() => {
                  const even = Array.from({ length: fileItem.pageCount }, (_, i) => i + 1).filter(
                    (p) => p % 2 === 0
                  );
                  setSelectedToDelete(even);
                  setRangeInput(formatPagesToRangeString(even));
                  setResult(null);
                }}
                className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 whitespace-nowrap shrink-0 cursor-pointer"
              >
                Select Even
              </button>
              <button
                type="button"
                onClick={() => {
                  setSelectedToDelete([]);
                  setRangeInput('');
                  setResult(null);
                  setError(null);
                }}
                className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 whitespace-nowrap shrink-0 cursor-pointer"
              >
                Clear Selection
              </button>
            </div>
          </div>

          <div>
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <span className="text-xs font-medium text-slate-500">
                Click any page to mark or unmark it for removal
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
                  const marked = deleteSet.has(pageNum);
                  return (
                    <button
                      key={pageNum}
                      type="button"
                      onClick={() => togglePage(pageNum)}
                      aria-pressed={marked}
                      className={`relative flex flex-col items-center rounded-xl border p-2 text-left transition-colors cursor-pointer ${
                        marked
                          ? 'border-red-500 bg-red-50 ring-1 ring-red-500'
                          : 'border-slate-200 bg-white hover:border-slate-300'
                      }`}
                    >
                      <div className="relative w-full">
                        <PdfPageThumbnail
                          pdfDoc={pdfDoc}
                          pageNumber={pageNum}
                          width={130}
                          className={`w-full aspect-[3/4] rounded-md border border-slate-200 ${
                            marked ? 'opacity-45' : ''
                          }`}
                        />
                        {marked && (
                          <div className="absolute inset-0 flex items-center justify-center">
                            <span className="inline-flex items-center gap-1 rounded-md bg-red-600 px-2 py-1 text-[11px] font-semibold text-white shadow-sm">
                              <Trash2 className="w-3 h-3" aria-hidden="true" />
                              Remove
                            </span>
                          </div>
                        )}
                      </div>
                      <span
                        className={`mt-2 text-xs font-mono tabular-nums ${
                          marked ? 'font-semibold text-red-700 line-through' : 'text-slate-600'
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
                    Updated PDF Ready
                  </p>
                  <p className="text-sm text-slate-600 tabular-nums mt-0.5">
                    {result.fileName} · {result.pageCount} page
                    {result.pageCount === 1 ? '' : 's'} remaining · {formatFileSize(result.size)}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => triggerPdfDownload(result.bytes, result.fileName)}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white hover:bg-blue-700 transition-colors whitespace-nowrap shrink-0 min-h-[44px] cursor-pointer"
              >
                <Download className="w-4 h-4" aria-hidden="true" />
                <span>Download Updated PDF</span>
              </button>
            </div>
          ) : (
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-2">
              <p className="text-sm text-slate-500 tabular-nums">
                {selectedToDelete.length === 0
                  ? 'Select pages you want to delete from this PDF.'
                  : remainingCount === 0
                  ? 'At least 1 page must remain.'
                  : `Removing ${selectedToDelete.length} page${
                      selectedToDelete.length === 1 ? '' : 's'
                    } (${remainingCount} kept).`}
              </p>

              <button
                type="button"
                disabled={
                  processing ||
                  Boolean(rangeParseError) ||
                  selectedToDelete.length === 0 ||
                  remainingCount === 0
                }
                onClick={handleDelete}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-6 py-3 text-sm font-semibold text-white shadow-sm hover:bg-blue-700 disabled:bg-slate-300 disabled:text-slate-500 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0 min-h-[44px] cursor-pointer"
              >
                {processing ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                    <span>Deleting Pages...</span>
                  </>
                ) : (
                  <span>Delete Selected Pages</span>
                )}
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
