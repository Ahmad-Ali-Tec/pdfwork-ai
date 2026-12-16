import { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  Download,
  FilePlus2,
  FileUp,
  GripVertical,
  Loader2,
  RotateCcw,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import type { JpgFileItem, JpgToPdfPageSize, ProcessedPdfResult } from '../types/pdf';
import {
  formatFileSize,
  jpgsToPdf,
  triggerPdfDownload,
  validateAndLoadJpg,
} from '../utils/pdfEngine';

interface JpgToPdfToolProps {
  onResetAll?: () => void;
}

const PAGE_SIZE_OPTIONS: { label: string; value: JpgToPdfPageSize }[] = [
  { label: 'Fit to Image', value: 'fit' },
  { label: 'A4 Page', value: 'a4' },
  { label: 'US Letter', value: 'letter' },
];

export function JpgToPdfTool({ onResetAll }: JpgToPdfToolProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [images, setImages] = useState<JpgFileItem[]>([]);
  const imagesRef = useRef<JpgFileItem[]>([]);
  const [pageSize, setPageSize] = useState<JpgToPdfPageSize>('fit');
  const [isDraggingOver, setIsDraggingOver] = useState(false);
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [loadingFiles, setLoadingFiles] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<ProcessedPdfResult | null>(null);

  const revokePreviews = (list: JpgFileItem[]) => {
    for (const item of list) {
      if (item.previewUrl) {
        URL.revokeObjectURL(item.previewUrl);
      }
    }
  };

  useEffect(() => {
    imagesRef.current = images;
  }, [images]);

  useEffect(() => {
    return () => {
      revokePreviews(imagesRef.current);
    };
  }, []);

  const handleAddImages = async (selected: File[]) => {
    if (selected.length === 0) return;
    setError(null);
    setResult(null);
    setLoadingFiles(true);

    const loaded: JpgFileItem[] = [];
    const errors: string[] = [];

    for (const file of selected) {
      try {
        const item = await validateAndLoadJpg(file);
        loaded.push(item);
      } catch (err) {
        errors.push(err instanceof Error ? err.message : `Failed to load ${file.name}.`);
      }
    }

    if (loaded.length > 0) {
      setImages((prev) => [...prev, ...loaded]);
    }
    if (errors.length > 0) {
      setError(errors.join(' '));
    }
    setLoadingFiles(false);
  };

  const moveImage = (fromIndex: number, toIndex: number) => {
    if (toIndex < 0 || toIndex >= images.length) return;
    setResult(null);
    setImages((prev) => {
      const next = [...prev];
      const [moved] = next.splice(fromIndex, 1);
      next.splice(toIndex, 0, moved);
      return next;
    });
  };

  const removeImage = (id: string) => {
    setResult(null);
    setError(null);
    setImages((prev) => {
      const target = prev.find((i) => i.id === id);
      if (target?.previewUrl) URL.revokeObjectURL(target.previewUrl);
      return prev.filter((i) => i.id !== id);
    });
  };

  const handleCreatePdf = async () => {
    if (images.length === 0) {
      setError('Add at least one JPG image to create a PDF.');
      return;
    }

    setError(null);
    setProcessing(true);
    try {
      const pdfResult = await jpgsToPdf(images, pageSize);
      setResult(pdfResult);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to convert JPG images to PDF.');
    } finally {
      setProcessing(false);
    }
  };

  const handleReset = () => {
    revokePreviews(imagesRef.current);
    setImages([]);
    setResult(null);
    setError(null);
    onResetAll?.();
  };

  const totalBytes = images.reduce((sum, item) => sum + item.size, 0);

  return (
    <div className="space-y-6">
      {error && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-900"
        >
          <AlertCircle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" aria-hidden="true" />
          <div className="flex-1">
            <p className="font-semibold">Unable to process image</p>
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

      {images.length === 0 ? (
        <div
          onDragOver={(e) => {
            e.preventDefault();
            e.stopPropagation();
            if (!loadingFiles && !isDraggingOver) setIsDraggingOver(true);
          }}
          onDragLeave={(e) => {
            e.preventDefault();
            e.stopPropagation();
            if (!e.currentTarget.contains(e.relatedTarget as Node)) {
              setIsDraggingOver(false);
            }
          }}
          onDrop={(e) => {
            e.preventDefault();
            e.stopPropagation();
            setIsDraggingOver(false);
            if (!loadingFiles && e.dataTransfer.files.length > 0) {
              void handleAddImages(Array.from(e.dataTransfer.files));
            }
          }}
          className={`relative rounded-2xl border-2 border-dashed transition-colors duration-150 px-6 py-12 sm:px-10 sm:py-16 ${
            isDraggingOver
              ? 'border-blue-600 bg-blue-50/70'
              : 'border-slate-300 bg-white hover:border-blue-400'
          }`}
        >
          <input
            ref={inputRef}
            type="file"
            accept=".jpg,.jpeg,image/jpeg"
            multiple
            disabled={loadingFiles}
            className="sr-only"
            onChange={(e) => {
              if (e.target.files) {
                void handleAddImages(Array.from(e.target.files));
                e.target.value = '';
              }
            }}
            aria-label="Choose JPG Images"
          />

          <div className="flex flex-col items-center text-center max-w-xl mx-auto">
            <div
              className={`w-14 h-14 mb-5 flex items-center justify-center rounded-xl transition-colors ${
                isDraggingOver ? 'bg-blue-600 text-white' : 'bg-blue-50 text-blue-600'
              }`}
            >
              <FileUp className="w-6 h-6" aria-hidden="true" />
            </div>
            <h3 className="font-display font-semibold text-slate-900 tracking-tight text-xl sm:text-2xl">
              Select JPG images to convert to PDF
            </h3>
            <p className="mt-2 text-sm sm:text-base text-slate-600 leading-relaxed">
              Upload one or more JPG/JPEG images, arrange their order, and combine them into a
              single PDF document.
            </p>
            <div className="mt-6">
              <button
                type="button"
                disabled={loadingFiles}
                onClick={() => inputRef.current?.click()}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-6 py-3 text-sm font-semibold text-white shadow-sm hover:bg-blue-700 disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 min-h-[44px] cursor-pointer"
              >
                {loadingFiles ? 'Loading Images...' : 'Choose JPG Images'}
              </button>
            </div>
            <div className="mt-5 flex items-center gap-2 text-xs text-slate-500">
              <ShieldCheck className="w-4 h-4 text-blue-600 shrink-0" aria-hidden="true" />
              <span>Processed locally in your browser · Files never leave your device</span>
            </div>
          </div>
        </div>
      ) : (
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-4">
            <div>
              <h3 className="font-display text-lg font-semibold text-slate-900">
                Selected JPG Images
              </h3>
              <p className="text-sm text-slate-600 tabular-nums mt-0.5">
                {images.length} image{images.length === 1 ? '' : 's'} ·{' '}
                {formatFileSize(totalBytes)}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <label className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer whitespace-nowrap shrink-0 min-h-[42px]">
                <FilePlus2 className="w-4 h-4 text-blue-600" aria-hidden="true" />
                <span>{loadingFiles ? 'Adding...' : 'Add More JPGs'}</span>
                <input
                  type="file"
                  accept=".jpg,.jpeg,image/jpeg"
                  multiple
                  disabled={loadingFiles}
                  className="sr-only"
                  onChange={(e) => {
                    if (e.target.files) {
                      void handleAddImages(Array.from(e.target.files));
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

          <div>
            <span className="block text-sm font-medium text-slate-800 mb-2">
              PDF Page Size
            </span>
            <div className="inline-flex flex-wrap rounded-xl bg-slate-100 p-1 gap-1">
              {PAGE_SIZE_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => {
                    setResult(null);
                    setPageSize(opt.value);
                  }}
                  className={`rounded-lg px-4 py-2 text-xs sm:text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    pageSize === opt.value
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <ul className="divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white overflow-hidden">
            {images.map((item, index) => (
              <li
                key={item.id}
                draggable
                onDragStart={() => setDragIndex(index)}
                onDragOver={(e) => e.preventDefault()}
                onDrop={() => {
                  if (dragIndex !== null && dragIndex !== index) {
                    moveImage(dragIndex, index);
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

                  <div className="w-12 h-16 rounded-md border border-slate-200 bg-slate-100 overflow-hidden flex items-center justify-center shrink-0">
                    {item.previewUrl && (
                      <img
                        src={item.previewUrl}
                        alt={item.name}
                        className="max-w-full max-h-full object-contain"
                      />
                    )}
                  </div>

                  <div className="min-w-0 flex-1">
                    <p className="font-medium text-slate-900 truncate text-sm sm:text-base">
                      {item.name}
                    </p>
                    <p className="text-xs text-slate-500 tabular-nums mt-0.5">
                      {Math.round(item.width)} × {Math.round(item.height)} px ·{' '}
                      {formatFileSize(item.size)}
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-end gap-1 shrink-0 border-t border-slate-100 pt-2 sm:border-t-0 sm:pt-0">
                  <button
                    type="button"
                    disabled={index === 0}
                    onClick={() => moveImage(index, index - 1)}
                    aria-label={`Move ${item.name} up`}
                    className="inline-flex items-center justify-center w-10 h-10 rounded-lg text-slate-600 hover:bg-slate-100 hover:text-slate-900 disabled:opacity-30 disabled:pointer-events-none transition-colors cursor-pointer"
                  >
                    <ArrowUp className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    disabled={index === images.length - 1}
                    onClick={() => moveImage(index, index + 1)}
                    aria-label={`Move ${item.name} down`}
                    className="inline-flex items-center justify-center w-10 h-10 rounded-lg text-slate-600 hover:bg-slate-100 hover:text-slate-900 disabled:opacity-30 disabled:pointer-events-none transition-colors cursor-pointer"
                  >
                    <ArrowDown className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => removeImage(item.id)}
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
                    PDF Created Successfully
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
                <span>Download PDF</span>
              </button>
            </div>
          ) : (
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-2">
              <p className="text-sm text-slate-500 tabular-nums">
                Ready to combine {images.length} JPG image{images.length === 1 ? '' : 's'} into
                one PDF.
              </p>

              <button
                type="button"
                disabled={images.length === 0 || processing}
                onClick={handleCreatePdf}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-6 py-3 text-sm font-semibold text-white shadow-sm hover:bg-blue-700 disabled:bg-slate-300 disabled:text-slate-500 transition-colors whitespace-nowrap shrink-0 min-h-[44px] cursor-pointer"
              >
                {processing ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                    <span>Creating PDF...</span>
                  </>
                ) : (
                  <span>Create PDF from JPGs</span>
                )}
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
