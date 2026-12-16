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
  PdfFileItem,
  ProcessedPdfResult,
  WatermarkColor,
  WatermarkPosition,
} from '../types/pdf';
import {
  addWatermarkToPdf,
  formatFileSize,
  triggerPdfDownload,
  validateAndLoadPdf,
} from '../utils/pdfEngine';
import { loadPdfJsDocument } from '../utils/pdfPreview';
import { DropZone } from './DropZone';
import { PdfPageThumbnail } from './PdfPageThumbnail';

interface WatermarkToolProps {
  initialFile: PdfFileItem | null;
  onFileLoaded?: (file: PdfFileItem) => void;
  onResetAll: () => void;
}

const POSITION_OPTIONS: { label: string; value: WatermarkPosition }[] = [
  { label: 'Center', value: 'center' },
  { label: 'Tiled Grid', value: 'tiled' },
  { label: 'Top Left', value: 'top-left' },
  { label: 'Top Right', value: 'top-right' },
  { label: 'Bottom Left', value: 'bottom-left' },
  { label: 'Bottom Right', value: 'bottom-right' },
];

const COLOR_OPTIONS: { label: string; value: WatermarkColor; textClass: string }[] = [
  { label: 'Slate', value: 'slate', textClass: 'text-slate-600' },
  { label: 'Blue', value: 'blue', textClass: 'text-blue-600' },
  { label: 'Red', value: 'red', textClass: 'text-red-600' },
];

export function WatermarkTool({
  initialFile,
  onFileLoaded,
  onResetAll,
}: WatermarkToolProps) {
  const [fileItem, setFileItem] = useState<PdfFileItem | null>(initialFile);
  const [pdfDoc, setPdfDoc] = useState<PDFDocumentProxy | null>(null);
  const [previewPage, setPreviewPage] = useState(1);

  const [text, setText] = useState('CONFIDENTIAL');
  const [fontSize, setFontSize] = useState(42);
  const [opacity, setOpacity] = useState(0.3);
  const [rotation, setRotation] = useState(-35);
  const [position, setPosition] = useState<WatermarkPosition>('center');
  const [color, setColor] = useState<WatermarkColor>('slate');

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

  const handleApplyWatermark = async () => {
    if (!fileItem) return;
    if (!text.trim()) {
      setError('Enter watermark text before applying.');
      return;
    }

    setError(null);
    setProcessing(true);
    try {
      const out = await addWatermarkToPdf(fileItem, {
        text,
        fontSize,
        opacity,
        rotation,
        position,
        color,
      });
      setResult(out);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to apply watermark.');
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

  const previewColorClass =
    COLOR_OPTIONS.find((c) => c.value === color)?.textClass ?? 'text-slate-600';

  const previewScaledFont = Math.max(10, Math.round(fontSize * 0.42));

  const getPositionClasses = (pos: WatermarkPosition) => {
    switch (pos) {
      case 'top-left':
        return 'items-start justify-start p-4';
      case 'top-right':
        return 'items-start justify-end p-4';
      case 'bottom-left':
        return 'items-end justify-start p-4';
      case 'bottom-right':
        return 'items-end justify-end p-4';
      default:
        return 'items-center justify-center p-4';
    }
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
            <p className="font-semibold">Unable to add watermark</p>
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
          title="Select a PDF file to add a text watermark"
          subtitle="Upload one PDF and customize watermark text, font size, opacity, rotation, and position with live preview."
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
            {/* Controls Column */}
            <div className="space-y-5">
              <div>
                <label
                  htmlFor="watermark-text"
                  className="block text-sm font-medium text-slate-800 mb-1.5"
                >
                  Watermark text
                </label>
                <input
                  id="watermark-text"
                  type="text"
                  maxLength={60}
                  value={text}
                  onChange={(e) => {
                    setResult(null);
                    setText(e.target.value);
                  }}
                  placeholder="e.g. CONFIDENTIAL"
                  className="w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <div className="flex items-center justify-between text-sm mb-1.5">
                    <label htmlFor="watermark-size" className="font-medium text-slate-800">
                      Font size
                    </label>
                    <span className="font-mono text-xs text-slate-600 tabular-nums">
                      {fontSize} pt
                    </span>
                  </div>
                  <input
                    id="watermark-size"
                    type="range"
                    min={16}
                    max={96}
                    step={2}
                    value={fontSize}
                    onChange={(e) => {
                      setResult(null);
                      setFontSize(Number(e.target.value));
                    }}
                    className="w-full accent-blue-600 cursor-pointer"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between text-sm mb-1.5">
                    <label htmlFor="watermark-opacity" className="font-medium text-slate-800">
                      Opacity
                    </label>
                    <span className="font-mono text-xs text-slate-600 tabular-nums">
                      {Math.round(opacity * 100)}%
                    </span>
                  </div>
                  <input
                    id="watermark-opacity"
                    type="range"
                    min={0.1}
                    max={1}
                    step={0.05}
                    value={opacity}
                    onChange={(e) => {
                      setResult(null);
                      setOpacity(Number(e.target.value));
                    }}
                    className="w-full accent-blue-600 cursor-pointer"
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between text-sm mb-1.5">
                  <label htmlFor="watermark-rotation" className="font-medium text-slate-800">
                    Rotation angle
                  </label>
                  <span className="font-mono text-xs text-slate-600 tabular-nums">
                    {rotation}°
                  </span>
                </div>
                <input
                  id="watermark-rotation"
                  type="range"
                  min={-90}
                  max={90}
                  step={5}
                  value={rotation}
                  onChange={(e) => {
                    setResult(null);
                    setRotation(Number(e.target.value));
                  }}
                  className="w-full accent-blue-600 cursor-pointer"
                />
                <div className="mt-2 flex flex-wrap gap-2">
                  {[-45, -35, 0, 45].map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => {
                        setResult(null);
                        setRotation(preset);
                      }}
                      className={`rounded-lg border px-2.5 py-1 text-xs font-mono tabular-nums cursor-pointer ${
                        rotation === preset
                          ? 'border-blue-600 bg-blue-50 text-blue-700 font-semibold'
                          : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100'
                      }`}
                    >
                      {preset}°
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <span className="block text-sm font-medium text-slate-800 mb-2">
                  Position
                </span>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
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

              <div>
                <span className="block text-sm font-medium text-slate-800 mb-2">
                  Text color
                </span>
                <div className="grid grid-cols-3 gap-2">
                  {COLOR_OPTIONS.map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => {
                        setResult(null);
                        setColor(opt.value);
                      }}
                      className={`rounded-xl border px-3 py-2 text-xs sm:text-sm font-medium transition-colors cursor-pointer ${
                        color === opt.value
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

            {/* Live Preview Column */}
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-slate-600">
                  Live watermark preview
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

                {text.trim() && (
                  <div
                    aria-hidden="true"
                    className={`pointer-events-none absolute inset-0 overflow-hidden flex ${getPositionClasses(
                      position
                    )}`}
                  >
                    {position === 'tiled' ? (
                      <div className="grid grid-cols-3 grid-rows-3 w-full h-full place-items-center">
                        {Array.from({ length: 9 }).map((_, idx) => (
                          <span
                            key={idx}
                            className={`font-display font-bold select-none whitespace-nowrap ${previewColorClass}`}
                            style={{
                              fontSize: `${Math.max(9, Math.round(previewScaledFont * 0.72))}px`,
                              opacity,
                              transform: `rotate(${-rotation}deg)`,
                            }}
                          >
                            {text}
                          </span>
                        ))}
                      </div>
                    ) : (
                      <span
                        className={`font-display font-bold select-none whitespace-nowrap ${previewColorClass}`}
                        style={{
                          fontSize: `${previewScaledFont}px`,
                          opacity,
                          transform: `rotate(${-rotation}deg)`,
                        }}
                      >
                        {text}
                      </span>
                    )}
                  </div>
                )}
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
                    Watermarked PDF Ready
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
                <span>Download Watermarked PDF</span>
              </button>
            </div>
          ) : (
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-2">
              <p className="text-sm text-slate-500 tabular-nums">
                Watermark will be applied to all {fileItem.pageCount} page
                {fileItem.pageCount === 1 ? '' : 's'}.
              </p>

              <button
                type="button"
                disabled={!text.trim() || processing}
                onClick={handleApplyWatermark}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-6 py-3 text-sm font-semibold text-white shadow-sm hover:bg-blue-700 disabled:bg-slate-300 disabled:text-slate-500 transition-colors whitespace-nowrap shrink-0 min-h-[44px] cursor-pointer"
              >
                {processing ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                    <span>Applying Watermark...</span>
                  </>
                ) : (
                  <span>Add Watermark to PDF</span>
                )}
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
