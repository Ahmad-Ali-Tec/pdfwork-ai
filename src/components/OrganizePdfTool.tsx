import { useEffect, useState } from 'react';
import type { PDFDocumentProxy } from 'pdfjs-dist';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  ArrowLeftRight,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Download,
  GripHorizontal,
  Loader2,
  RotateCcw,
} from 'lucide-react';
import type { PdfFileItem, ProcessedPdfResult } from '../types/pdf';
import {
  formatFileSize,
  organizePdfPages,
  triggerPdfDownload,
  validateAndLoadPdf,
} from '../utils/pdfEngine';
import { loadPdfJsDocument } from '../utils/pdfPreview';
import { DropZone } from './DropZone';
import { PdfPageThumbnail } from './PdfPageThumbnail';

interface OrganizePdfToolProps {
  initialFile: PdfFileItem | null;
  onFileLoaded?: (file: PdfFileItem) => void;
  onResetAll: () => void;
}

const PAGES_PER_VIEW = 48;

export function OrganizePdfTool({
  initialFile,
  onFileLoaded,
  onResetAll,
}: OrganizePdfToolProps) {
  const [fileItem, setFileItem] = useState<PdfFileItem | null>(initialFile);
  const [pdfDoc, setPdfDoc] = useState<PDFDocumentProxy | null>(null);
  const [pageOrder, setPageOrder] = useState<number[]>(
    initialFile ? Array.from({ length: initialFile.pageCount }, (_, i) => i + 1) : []
  );
  const [viewPage, setViewPage] = useState(0);
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [overIndex, setOverIndex] = useState<number | null>(null);
  const [loadingFile, setLoadingFile] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<ProcessedPdfResult | null>(null);

  useEffect(() => {
    if (initialFile && initialFile.id !== fileItem?.id) {
      setFileItem(initialFile);
      setPageOrder(Array.from({ length: initialFile.pageCount }, (_, i) => i + 1));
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

  const handleFileSelected = async (selected: File[]) => {
    const file = selected[0];
    if (!file) return;

    setError(null);
    setResult(null);
    setLoadingFile(true);
    try {
      const item = await validateAndLoadPdf(file);
      setFileItem(item);
      setPageOrder(Array.from({ length: item.pageCount }, (_, i) => i + 1));
      setViewPage(0);
      onFileLoaded?.(item);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load the selected PDF.');
    } finally {
      setLoadingFile(false);
    }
  };

  const movePage = (fromIndex: number, toIndex: number) => {
    if (
      fromIndex === toIndex ||
      fromIndex < 0 ||
      toIndex < 0 ||
      fromIndex >= pageOrder.length ||
      toIndex >= pageOrder.length
    ) {
      return;
    }
    setResult(null);
    setPageOrder((prev) => {
      const next = [...prev];
      const [moved] = next.splice(fromIndex, 1);
      next.splice(toIndex, 0, moved);
      return next;
    });
  };

  const handleReverseOrder = () => {
    setResult(null);
    setPageOrder((prev) => [...prev].reverse());
  };

  const handleRestoreOrder = () => {
    if (!fileItem) return;
    setResult(null);
    setPageOrder(Array.from({ length: fileItem.pageCount }, (_, i) => i + 1));
  };

  const handleSave = async () => {
    if (!fileItem) return;
    setError(null);
    setProcessing(true);
    try {
      const organized = await organizePdfPages(fileItem, pageOrder);
      setResult(organized);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to reorganize pages.');
    } finally {
      setProcessing(false);
    }
  };

  const handleReset = () => {
    setFileItem(null);
    setPdfDoc(null);
    setPageOrder([]);
    setViewPage(0);
    setResult(null);
    setError(null);
    onResetAll();
  };

  const totalViews = pageOrder.length > 0 ? Math.ceil(pageOrder.length / PAGES_PER_VIEW) : 0;
  const sliceStart = viewPage * PAGES_PER_VIEW;
  const sliceEnd = Math.min(pageOrder.length, sliceStart + PAGES_PER_VIEW);
  const visibleEntries = pageOrder.slice(sliceStart, sliceEnd);

  const hasOrderChanged = pageOrder.some((pageNum, idx) => pageNum !== idx + 1);

  return (
    <div className="space-y-6">
      {error && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-900"
        >
          <AlertCircle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" aria-hidden="true" />
          <div className="flex-1">
            <p className="font-semibold">Unable to organize PDF</p>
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
          title="Select a PDF file to organize pages"
          subtitle="Upload one PDF and drag and drop page thumbnails (or use move controls) to set a custom page order."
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
                {hasOrderChanged ? 'Custom order' : 'Original order'}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleReverseOrder}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs sm:text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 min-h-[40px] cursor-pointer"
              >
                <ArrowLeftRight className="w-4 h-4 text-blue-600" aria-hidden="true" />
                <span>Reverse Order</span>
              </button>
              <button
                type="button"
                disabled={!hasOrderChanged}
                onClick={handleRestoreOrder}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs sm:text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40 transition-colors whitespace-nowrap shrink-0 min-h-[40px] cursor-pointer"
              >
                <span>Restore Order</span>
              </button>
              <button
                type="button"
                onClick={handleReset}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs sm:text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 min-h-[40px] cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" aria-hidden="true" />
                <span>Reset</span>
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-medium text-slate-500">
              Drag and drop any page card to reorder, or use the arrow buttons on mobile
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
                  Positions {sliceStart + 1}–{sliceEnd} of {pageOrder.length}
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

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3 max-h-[460px] overflow-y-auto p-1">
            {visibleEntries.map((originalPageNum, idxInView) => {
              const globalIndex = sliceStart + idxInView;
              const isDraggingThis = dragIndex === globalIndex;
              const isDropTarget = overIndex === globalIndex && dragIndex !== globalIndex;

              return (
                <div
                  key={`${originalPageNum}-${globalIndex}`}
                  draggable
                  onDragStart={() => {
                    setDragIndex(globalIndex);
                    setOverIndex(globalIndex);
                  }}
                  onDragOver={(e) => {
                    e.preventDefault();
                    if (overIndex !== globalIndex) {
                      setOverIndex(globalIndex);
                    }
                  }}
                  onDrop={(e) => {
                    e.preventDefault();
                    if (dragIndex !== null && dragIndex !== globalIndex) {
                      movePage(dragIndex, globalIndex);
                    }
                    setDragIndex(null);
                    setOverIndex(null);
                  }}
                  onDragEnd={() => {
                    setDragIndex(null);
                    setOverIndex(null);
                  }}
                  className={`flex flex-col rounded-xl border p-2.5 transition-colors select-none cursor-grab active:cursor-grabbing ${
                    isDraggingThis
                      ? 'border-blue-600 bg-blue-50 opacity-70'
                      : isDropTarget
                      ? 'border-blue-600 bg-blue-50/70 ring-2 ring-blue-500/40'
                      : 'border-slate-200 bg-white hover:border-slate-300'
                  }`}
                >
                  <div className="flex items-center justify-between text-[11px] font-mono text-slate-500 tabular-nums mb-1.5">
                    <span className="font-semibold text-slate-700">#{globalIndex + 1}</span>
                    <GripHorizontal className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
                  </div>

                  <PdfPageThumbnail
                    pdfDoc={pdfDoc}
                    pageNumber={originalPageNum}
                    width={130}
                    className="w-full aspect-[3/4] rounded-md border border-slate-200 pointer-events-none"
                  />

                  <div className="mt-2 flex items-center justify-between gap-1">
                    <span className="text-[11px] font-mono text-slate-500 tabular-nums">
                      Orig. p.{originalPageNum}
                    </span>

                    <div className="flex items-center gap-0.5">
                      <button
                        type="button"
                        disabled={globalIndex === 0}
                        onClick={() => movePage(globalIndex, globalIndex - 1)}
                        aria-label={`Move original page ${originalPageNum} earlier`}
                        className="inline-flex items-center justify-center w-7 h-7 rounded-md text-slate-600 hover:bg-slate-100 disabled:opacity-30 cursor-pointer"
                      >
                        <ArrowLeft className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={globalIndex === pageOrder.length - 1}
                        onClick={() => movePage(globalIndex, globalIndex + 1)}
                        aria-label={`Move original page ${originalPageNum} later`}
                        className="inline-flex items-center justify-center w-7 h-7 rounded-md text-slate-600 hover:bg-slate-100 disabled:opacity-30 cursor-pointer"
                      >
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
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
                    Organized PDF Ready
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
                <span>Download Organized PDF</span>
              </button>
            </div>
          ) : (
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-2">
              <p className="text-sm text-slate-500 tabular-nums">
                {fileItem.pageCount} page{fileItem.pageCount === 1 ? '' : 's'} ready to export in{' '}
                {hasOrderChanged ? 'your custom order' : 'the current order'}.
              </p>

              <button
                type="button"
                disabled={processing}
                onClick={handleSave}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-6 py-3 text-sm font-semibold text-white shadow-sm hover:bg-blue-700 disabled:bg-slate-300 disabled:text-slate-500 transition-colors whitespace-nowrap shrink-0 min-h-[44px] cursor-pointer"
              >
                {processing ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                    <span>Saving Organized PDF...</span>
                  </>
                ) : (
                  <span>Save Organized PDF</span>
                )}
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
