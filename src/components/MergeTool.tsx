import { useEffect, useRef, useState } from 'react';
import type { PDFDocumentProxy } from 'pdfjs-dist';
import {
  AlertCircle,
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  Download,
  FilePlus2,
  GripVertical,
  Loader2,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import type { PdfFileItem, ProcessedPdfResult } from '../types/pdf';
import {
  formatFileSize,
  mergePdfFiles,
  triggerPdfDownload,
  validateAndLoadPdf,
} from '../utils/pdfEngine';
import { loadPdfJsDocument } from '../utils/pdfPreview';
import { DropZone } from './DropZone';
import { PdfPageThumbnail } from './PdfPageThumbnail';

interface MergeToolProps {
  initialFiles: PdfFileItem[];
  onResetAll: () => void;
}

export function MergeTool({ initialFiles, onResetAll }: MergeToolProps) {
  const [files, setFiles] = useState<PdfFileItem[]>(initialFiles);
  const [previewDocs, setPreviewDocs] = useState<Record<string, PDFDocumentProxy>>({});
  const requestedPreviewIds = useRef<Set<string>>(new Set());
  const previewDocsRef = useRef<Record<string, PDFDocumentProxy>>({});
  const [loadingFiles, setLoadingFiles] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<ProcessedPdfResult | null>(null);
  const [dragIndex, setDragIndex] = useState<number | null>(null);

  useEffect(() => {
    previewDocsRef.current = previewDocs;
  }, [previewDocs]);

  useEffect(() => {
    if (initialFiles.length > 0) {
      setFiles(initialFiles);
      setResult(null);
      setError(null);
    }
  }, [initialFiles]);

  useEffect(() => {
    let active = true;

    const loadMissingPreviews = async () => {
      for (const item of files) {
        if (requestedPreviewIds.current.has(item.id)) continue;
        requestedPreviewIds.current.add(item.id);
        try {
          const doc = await loadPdfJsDocument(item.bytes);
          if (active) {
            setPreviewDocs((prev) => ({ ...prev, [item.id]: doc }));
          } else {
            void doc.loadingTask.destroy();
          }
        } catch {
          // Preview failure shouldn't block PDF-lib operations
        }
      }
    };

    void loadMissingPreviews();

    return () => {
      active = false;
    };
  }, [files]);

  // Dispose all PDF.js documents on unmount
  useEffect(() => {
    return () => {
      Object.values(previewDocsRef.current).forEach((doc) => {
        void doc.loadingTask.destroy();
      });
    };
  }, []);

  const handleAddFiles = async (selected: File[]) => {
    setError(null);
    setResult(null);
    setLoadingFiles(true);

    const loaded: PdfFileItem[] = [];
    const errors: string[] = [];

    for (const file of selected) {
      try {
        const item = await validateAndLoadPdf(file);
        loaded.push(item);
      } catch (err) {
        errors.push(err instanceof Error ? err.message : `Failed to read ${file.name}.`);
      }
    }

    if (loaded.length > 0) {
      setFiles((prev) => [...prev, ...loaded]);
    }
    if (errors.length > 0) {
      setError(errors.join(' '));
    }
    setLoadingFiles(false);
  };

  const moveFile = (fromIndex: number, toIndex: number) => {
    if (toIndex < 0 || toIndex >= files.length) return;
    setResult(null);
    setFiles((prev) => {
      const next = [...prev];
      const [moved] = next.splice(fromIndex, 1);
      next.splice(toIndex, 0, moved);
      return next;
    });
  };

  const removeFile = (id: string) => {
    setResult(null);
    setError(null);
    setFiles((prev) => prev.filter((f) => f.id !== id));
    requestedPreviewIds.current.delete(id);
    const existingDoc = previewDocsRef.current[id];
    if (existingDoc) {
      void existingDoc.loadingTask.destroy();
      setPreviewDocs((prev) => {
        const next = { ...prev };
        delete next[id];
        return next;
      });
    }
  };

  const handleMerge = async () => {
    if (files.length < 2) {
      setError('Add at least two PDF files to merge them.');
      return;
    }

    setError(null);
    setProcessing(true);
    try {
      const merged = await mergePdfFiles(files);
      setResult(merged);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'An unexpected error occurred while merging PDFs.'
      );
    } finally {
      setProcessing(false);
    }
  };

  const handleReset = () => {
    Object.values(previewDocsRef.current).forEach((doc) => {
      void doc.loadingTask.destroy();
    });
    requestedPreviewIds.current.clear();
    setPreviewDocs({});
    setFiles([]);
    setResult(null);
    setError(null);
    onResetAll();
  };

  const totalPages = files.reduce((sum, item) => sum + item.pageCount, 0);
  const totalBytes = files.reduce((sum, item) => sum + item.size, 0);

  return (
    <div className="space-y-6">
      {error && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-900"
        >
          <AlertCircle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" aria-hidden="true" />
          <div className="flex-1">
            <p className="font-semibold">Unable to process file</p>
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

      {files.length === 0 ? (
        <DropZone
          multiple
          isLoading={loadingFiles}
          title="Select PDF files to merge"
          subtitle="Upload two or more PDF documents. Arrange them in any order and combine them into one PDF."
          buttonLabel="Choose PDF Files"
          onFilesSelected={handleAddFiles}
        />
      ) : (
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-4">
            <div>
              <h3 className="font-display text-lg font-semibold text-slate-900">
                Selected Documents
              </h3>
              <p className="text-sm text-slate-600 tabular-nums mt-0.5">
                {files.length} file{files.length === 1 ? '' : 's'} · {totalPages} total page
                {totalPages === 1 ? '' : 's'} · {formatFileSize(totalBytes)}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <label className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer whitespace-nowrap shrink-0 min-h-[42px]">
                <FilePlus2 className="w-4 h-4 text-blue-600" aria-hidden="true" />
                <span>{loadingFiles ? 'Adding...' : 'Add More PDFs'}</span>
                <input
                  type="file"
                  accept=".pdf,application/pdf"
                  multiple
                  disabled={loadingFiles}
                  className="sr-only"
                  onChange={(e) => {
                    if (e.target.files) {
                      void handleAddFiles(Array.from(e.target.files));
                      e.target.value = '';
                    }
                  }}
                />
              </label>

              <button
                type="button"
                onClick={handleReset}
                className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 min-h-[42px] cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" aria-hidden="true" />
                <span>Reset</span>
              </button>
            </div>
          </div>

          <p className="text-xs text-slate-500">
            Drag rows or use the arrow buttons to set the exact merge order.
          </p>

          <ul className="divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white overflow-hidden">
            {files.map((item, index) => (
              <li
                key={item.id}
                draggable
                onDragStart={() => setDragIndex(index)}
                onDragOver={(e) => e.preventDefault()}
                onDrop={() => {
                  if (dragIndex !== null && dragIndex !== index) {
                    moveFile(dragIndex, index);
                  }
                  setDragIndex(null);
                }}
                onDragEnd={() => setDragIndex(null)}
                className={`flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-4 p-3.5 sm:p-4 transition-colors ${
                  dragIndex === index ? 'bg-blue-50/70' : 'hover:bg-slate-50'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0 flex-1">
                  <div
                    className="hidden sm:flex items-center justify-center text-slate-400 cursor-grab active:cursor-grabbing"
                    aria-hidden="true"
                  >
                    <GripVertical className="w-5 h-5" />
                  </div>

                  <span className="w-6 text-xs font-mono font-semibold text-slate-400 tabular-nums shrink-0 text-center">
                    {String(index + 1).padStart(2, '0')}
                  </span>

                  <PdfPageThumbnail
                    pdfDoc={previewDocs[item.id] ?? null}
                    pageNumber={1}
                    width={56}
                    className="w-12 h-16 rounded-md border border-slate-200 shrink-0"
                  />

                  <div className="min-w-0 flex-1">
                    <p className="font-medium text-slate-900 truncate text-sm sm:text-base">
                      {item.name}
                    </p>
                    <p className="text-xs text-slate-500 tabular-nums mt-0.5">
                      {item.pageCount} page{item.pageCount === 1 ? '' : 's'} ·{' '}
                      {formatFileSize(item.size)}
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-end gap-1 shrink-0 border-t border-slate-100 pt-2 sm:border-t-0 sm:pt-0">
                  <button
                    type="button"
                    disabled={index === 0}
                    onClick={() => moveFile(index, index - 1)}
                    aria-label={`Move ${item.name} up`}
                    className="inline-flex items-center justify-center w-10 h-10 rounded-lg text-slate-600 hover:bg-slate-100 hover:text-slate-900 disabled:opacity-30 disabled:pointer-events-none transition-colors cursor-pointer"
                  >
                    <ArrowUp className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    disabled={index === files.length - 1}
                    onClick={() => moveFile(index, index + 1)}
                    aria-label={`Move ${item.name} down`}
                    className="inline-flex items-center justify-center w-10 h-10 rounded-lg text-slate-600 hover:bg-slate-100 hover:text-slate-900 disabled:opacity-30 disabled:pointer-events-none transition-colors cursor-pointer"
                  >
                    <ArrowDown className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => removeFile(item.id)}
                    aria-label={`Remove ${item.name}`}
                    className="inline-flex items-center justify-center w-10 h-10 rounded-lg text-slate-500 hover:bg-red-50 hover:text-red-600 transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </li>
            ))}
          </ul>

          {result ? (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-start gap-3">
                <CheckCircle2
                  className="w-6 h-6 text-emerald-600 shrink-0 mt-0.5"
                  aria-hidden="true"
                />
                <div>
                  <p className="font-display font-semibold text-slate-900">
                    Merged PDF Ready
                  </p>
                  <p className="text-sm text-slate-600 tabular-nums mt-0.5">
                    {result.fileName} · {result.pageCount} pages · {formatFileSize(result.size)}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => triggerPdfDownload(result.bytes, result.fileName)}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white hover:bg-blue-700 transition-colors whitespace-nowrap shrink-0 min-h-[44px] cursor-pointer"
                >
                  <Download className="w-4 h-4" aria-hidden="true" />
                  <span>Download Merged PDF</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-2">
              <p className="text-sm text-slate-500">
                {files.length < 2
                  ? 'Add at least one more PDF file to enable merging.'
                  : `Ready to combine ${files.length} documents (${totalPages} pages).`}
              </p>

              <button
                type="button"
                disabled={files.length < 2 || processing}
                onClick={handleMerge}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-6 py-3 text-sm font-semibold text-white shadow-sm hover:bg-blue-700 disabled:bg-slate-300 disabled:text-slate-500 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0 min-h-[44px] cursor-pointer"
              >
                {processing ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                    <span>Merging PDFs...</span>
                  </>
                ) : (
                  <span>Merge PDFs</span>
                )}
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
