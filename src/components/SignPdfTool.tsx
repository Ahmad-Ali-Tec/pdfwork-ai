import { useEffect, useRef, useState } from 'react';
import type { PDFDocumentProxy } from 'pdfjs-dist';
import {
  AlertCircle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Download,
  Eraser,
  Info,
  Loader2,
  PenTool,
  RotateCcw,
  Upload,
} from 'lucide-react';
import type { PdfFileItem, ProcessedPdfResult } from '../types/pdf';
import { formatFileSize, triggerPdfDownload, validateAndLoadPdf } from '../utils/pdfEngine';
import { signPdfFile } from '../utils/pdfAdvanced';
import { loadPdfJsDocument } from '../utils/pdfPreview';
import { DropZone } from './DropZone';
import { PdfPageThumbnail } from './PdfPageThumbnail';

interface SignPdfToolProps {
  initialFile: PdfFileItem | null;
  onFileLoaded?: (file: PdfFileItem) => void;
  onResetAll: () => void;
}

const PEN_COLORS = [
  { label: 'Black', hex: '#0F172A' },
  { label: 'Navy', hex: '#1E3A8A' },
  { label: 'Blue', hex: '#2563EB' },
];

export function SignPdfTool({
  initialFile,
  onFileLoaded,
  onResetAll,
}: SignPdfToolProps) {
  const [fileItem, setFileItem] = useState<PdfFileItem | null>(initialFile);
  const [pdfDoc, setPdfDoc] = useState<PDFDocumentProxy | null>(null);
  const [targetPage, setTargetPage] = useState(1);

  const [sigMode, setSigMode] = useState<'draw' | 'upload'>('draw');
  const [penColor, setPenColor] = useState('#0F172A');
  const [hasDrawn, setHasDrawn] = useState(false);

  const drawCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const isDrawingRef = useRef(false);
  const lastPointRef = useRef<{ x: number; y: number } | null>(null);

  const [signatureDataUrl, setSignatureDataUrl] = useState<string | null>(null);
  const [signatureBytes, setSignatureBytes] = useState<Uint8Array | null>(null);
  const [signatureFormat, setSignatureFormat] = useState<'png' | 'jpg'>('png');

  // Normalized placement (0..1 relative to page)
  const [xRatio, setXRatio] = useState(0.56);
  const [yRatio, setYRatio] = useState(0.76);
  const [widthRatio, setWidthRatio] = useState(0.28);

  const previewContainerRef = useRef<HTMLDivElement | null>(null);
  const dragOffsetRef = useRef<{ dx: number; dy: number } | null>(null);

  const [loadingFile, setLoadingFile] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<ProcessedPdfResult | null>(null);

  useEffect(() => {
    if (initialFile && initialFile.id !== fileItem?.id) {
      setFileItem(initialFile);
      setTargetPage(1);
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
      setTargetPage(1);
      onFileLoaded?.(item);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load the selected PDF.');
    } finally {
      setLoadingFile(false);
    }
  };

  const syncDrawnSignature = () => {
    const canvas = drawCanvasRef.current;
    if (!canvas) return;
    canvas.toBlob((blob) => {
      if (!blob) return;
      void blob.arrayBuffer().then((buf) => {
        setSignatureBytes(new Uint8Array(buf));
        setSignatureFormat('png');
        setSignatureDataUrl(canvas.toDataURL('image/png'));
      });
    }, 'image/png');
  };

  const getCanvasCoords = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = drawCanvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / Math.max(1, rect.width);
    const scaleY = canvas.height / Math.max(1, rect.height);
    return {
      x: (e.clientX - rect.left) * scaleX,
      y: (e.clientY - rect.top) * scaleY,
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = drawCanvasRef.current;
    if (!canvas) return;
    canvas.setPointerCapture(e.pointerId);
    isDrawingRef.current = true;
    lastPointRef.current = getCanvasCoords(e);
    setResult(null);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isDrawingRef.current || !lastPointRef.current) return;
    const canvas = drawCanvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;

    const pt = getCanvasCoords(e);
    ctx.strokeStyle = penColor;
    ctx.lineWidth = 3.2;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(lastPointRef.current.x, lastPointRef.current.y);
    ctx.lineTo(pt.x, pt.y);
    ctx.stroke();

    lastPointRef.current = pt;
    if (!hasDrawn) setHasDrawn(true);
  };

  const handlePointerUp = () => {
    if (!isDrawingRef.current) return;
    isDrawingRef.current = false;
    lastPointRef.current = null;
    if (hasDrawn) {
      syncDrawnSignature();
    }
  };

  const clearDrawing = () => {
    const canvas = drawCanvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (canvas && ctx) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    }
    setHasDrawn(false);
    setSignatureBytes(null);
    setSignatureDataUrl(null);
    setResult(null);
  };

  const handleSignatureImageUpload = async (file: File | undefined) => {
    if (!file) return;
    setError(null);
    setResult(null);

    if (file.size === 0 || file.size > 10 * 1024 * 1024) {
      setError('Signature image must be between 1 byte and 10 MB.');
      return;
    }

    const lower = file.name.toLowerCase();
    const isPng = lower.endsWith('.png') || file.type === 'image/png';
    const isJpg =
      lower.endsWith('.jpg') || lower.endsWith('.jpeg') || file.type === 'image/jpeg';

    if (!isPng && !isJpg) {
      setError('Upload a PNG or JPG signature image.');
      return;
    }

    const bytes = new Uint8Array(await file.arrayBuffer());
    const validPng =
      bytes.length >= 4 &&
      bytes[0] === 0x89 &&
      bytes[1] === 0x50 &&
      bytes[2] === 0x4e &&
      bytes[3] === 0x47;
    const validJpg =
      bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;

    if ((isPng && !validPng) || (isJpg && !validJpg)) {
      setError(`"${file.name}" does not have a valid ${isPng ? 'PNG' : 'JPEG'} signature.`);
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setSignatureDataUrl(reader.result);
        setSignatureBytes(bytes);
        setSignatureFormat(isPng ? 'png' : 'jpg');
      }
    };
    reader.readAsDataURL(file);
  };

  const startDragOverlay = (e: React.PointerEvent<HTMLDivElement>) => {
    const container = previewContainerRef.current;
    if (!container) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const rect = container.getBoundingClientRect();
    const pointerX = (e.clientX - rect.left) / rect.width;
    const pointerY = (e.clientY - rect.top) / rect.height;
    dragOffsetRef.current = { dx: pointerX - xRatio, dy: pointerY - yRatio };
    setResult(null);
  };

  const moveDragOverlay = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragOffsetRef.current || !previewContainerRef.current) return;
    const rect = previewContainerRef.current.getBoundingClientRect();
    const pointerX = (e.clientX - rect.left) / rect.width;
    const pointerY = (e.clientY - rect.top) / rect.height;
    const nextX = Math.max(0, Math.min(1 - widthRatio, pointerX - dragOffsetRef.current.dx));
    const nextY = Math.max(0, Math.min(0.9, pointerY - dragOffsetRef.current.dy));
    setXRatio(nextX);
    setYRatio(nextY);
  };

  const endDragOverlay = () => {
    dragOffsetRef.current = null;
  };

  const handleExportSigned = async () => {
    if (!fileItem) return;
    if (!signatureBytes) {
      setError('Draw or upload a signature image before signing the PDF.');
      return;
    }

    setError(null);
    setProcessing(true);
    try {
      const signed = await signPdfFile(fileItem, signatureBytes, signatureFormat, {
        pageNumber: targetPage,
        xRatio,
        yRatio,
        widthRatio,
      });
      setResult(signed);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to sign this PDF.');
    } finally {
      setProcessing(false);
    }
  };

  const handleReset = () => {
    setFileItem(null);
    setPdfDoc(null);
    setTargetPage(1);
    clearDrawing();
    setResult(null);
    setError(null);
    onResetAll();
  };

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-blue-200 bg-blue-50/70 p-4 flex items-start gap-3 text-xs sm:text-sm text-slate-700">
        <Info className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" aria-hidden="true" />
        <p>
          <span className="font-semibold text-slate-900">Visual signature only:</span> This
          tool embeds a visual signature image onto your PDF locally in the browser. It does not
          create a cryptographic or certificate-backed digital signature.
        </p>
      </div>

      {error && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-900"
        >
          <AlertCircle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" aria-hidden="true" />
          <div className="flex-1">
            <p className="font-semibold">Unable to sign PDF</p>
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
          title="Select a PDF file to sign"
          subtitle="Draw your signature or upload a PNG/JPG signature image, place and resize it on any page, and export the signed PDF."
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

          <div className="grid gap-8 lg:grid-cols-[1fr_1fr] items-start">
            {/* Left: Signature Input & Placement Controls */}
            <div className="space-y-5">
              <div className="inline-flex rounded-xl bg-slate-100 p-1 w-full sm:w-auto">
                <button
                  type="button"
                  onClick={() => setSigMode('draw')}
                  className={`flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 rounded-lg px-4 py-2 text-sm font-medium transition-colors cursor-pointer ${
                    sigMode === 'draw'
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <PenTool className="w-4 h-4" aria-hidden="true" />
                  <span>Draw Signature</span>
                </button>
                <button
                  type="button"
                  onClick={() => setSigMode('upload')}
                  className={`flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 rounded-lg px-4 py-2 text-sm font-medium transition-colors cursor-pointer ${
                    sigMode === 'upload'
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Upload className="w-4 h-4" aria-hidden="true" />
                  <span>Upload Image</span>
                </button>
              </div>

              {sigMode === 'draw' ? (
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      {PEN_COLORS.map((c) => (
                        <button
                          key={c.hex}
                          type="button"
                          onClick={() => setPenColor(c.hex)}
                          className={`rounded-lg border px-2.5 py-1 text-xs font-medium cursor-pointer ${
                            penColor === c.hex
                              ? 'border-blue-600 bg-blue-50 text-blue-800'
                              : 'border-slate-200 bg-white text-slate-700'
                          }`}
                        >
                          {c.label}
                        </button>
                      ))}
                    </div>

                    <button
                      type="button"
                      onClick={clearDrawing}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                    >
                      <Eraser className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Clear Pad</span>
                    </button>
                  </div>

                  <div className="rounded-xl border-2 border-dashed border-slate-300 bg-white overflow-hidden">
                    <canvas
                      ref={drawCanvasRef}
                      width={520}
                      height={180}
                      onPointerDown={handlePointerDown}
                      onPointerMove={handlePointerMove}
                      onPointerUp={handlePointerUp}
                      onPointerCancel={handlePointerUp}
                      className="w-full h-40 touch-none cursor-crosshair block"
                    />
                  </div>
                  <p className="text-xs text-slate-500">
                    Draw using your mouse, trackpad, or finger on touchscreen devices.
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  <label className="flex flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 px-6 py-8 text-center cursor-pointer hover:border-blue-400 transition-colors">
                    <Upload className="w-6 h-6 text-blue-600 mb-2" aria-hidden="true" />
                    <span className="text-sm font-semibold text-slate-800">
                      Choose PNG or JPG signature image
                    </span>
                    <span className="text-xs text-slate-500 mt-1">
                      Transparent PNG recommended · Max 10 MB
                    </span>
                    <input
                      type="file"
                      accept=".png,.jpg,.jpeg,image/png,image/jpeg"
                      className="sr-only"
                      onChange={(e) => {
                        void handleSignatureImageUpload(e.target.files?.[0]);
                        e.target.value = '';
                      }}
                    />
                  </label>

                  {signatureDataUrl && (
                    <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-white p-3">
                      <img
                        src={signatureDataUrl}
                        alt="Uploaded signature preview"
                        className="h-12 object-contain"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          setSignatureDataUrl(null);
                          setSignatureBytes(null);
                        }}
                        className="text-xs font-medium text-red-600 hover:underline cursor-pointer"
                      >
                        Remove
                      </button>
                    </div>
                  )}
                </div>
              )}

              <div className="space-y-4 pt-2 border-t border-slate-200">
                <div>
                  <div className="flex items-center justify-between text-sm mb-1">
                    <label htmlFor="sig-size" className="font-medium text-slate-800">
                      Signature width
                    </label>
                    <span className="font-mono text-xs text-slate-600 tabular-nums">
                      {Math.round(widthRatio * 100)}% of page
                    </span>
                  </div>
                  <input
                    id="sig-size"
                    type="range"
                    min={0.1}
                    max={0.65}
                    step={0.02}
                    value={widthRatio}
                    onChange={(e) => {
                      setResult(null);
                      const nextW = Number(e.target.value);
                      setWidthRatio(nextW);
                      setXRatio((x) => Math.min(x, 1 - nextW));
                    }}
                    className="w-full accent-blue-600 cursor-pointer"
                  />
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <div className="flex items-center justify-between text-xs mb-1">
                      <label htmlFor="sig-x" className="font-medium text-slate-700">
                        Horizontal position
                      </label>
                      <span className="font-mono text-slate-500 tabular-nums">
                        {Math.round(xRatio * 100)}%
                      </span>
                    </div>
                    <input
                      id="sig-x"
                      type="range"
                      min={0}
                      max={Math.max(0.05, 1 - widthRatio)}
                      step={0.01}
                      value={xRatio}
                      onChange={(e) => {
                        setResult(null);
                        setXRatio(Number(e.target.value));
                      }}
                      className="w-full accent-blue-600 cursor-pointer"
                    />
                  </div>
                  <div>
                    <div className="flex items-center justify-between text-xs mb-1">
                      <label htmlFor="sig-y" className="font-medium text-slate-700">
                        Vertical position
                      </label>
                      <span className="font-mono text-slate-500 tabular-nums">
                        {Math.round(yRatio * 100)}%
                      </span>
                    </div>
                    <input
                      id="sig-y"
                      type="range"
                      min={0}
                      max={0.9}
                      step={0.01}
                      value={yRatio}
                      onChange={(e) => {
                        setResult(null);
                        setYRatio(Number(e.target.value));
                      }}
                      className="w-full accent-blue-600 cursor-pointer"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Right: Interactive PDF Page Preview */}
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-slate-600">
                  Drag signature on page to position
                </span>
                {fileItem.pageCount > 1 && (
                  <div className="flex items-center gap-1.5 text-xs text-slate-600 tabular-nums">
                    <button
                      type="button"
                      disabled={targetPage <= 1}
                      onClick={() => {
                        setResult(null);
                        setTargetPage((p) => Math.max(1, p - 1));
                      }}
                      aria-label="Previous page"
                      className="inline-flex items-center justify-center w-7 h-7 rounded-md border border-slate-200 bg-white hover:bg-slate-100 disabled:opacity-40 cursor-pointer"
                    >
                      <ChevronLeft className="w-3.5 h-3.5" />
                    </button>
                    <span>
                      Page {targetPage} / {fileItem.pageCount}
                    </span>
                    <button
                      type="button"
                      disabled={targetPage >= fileItem.pageCount}
                      onClick={() => {
                        setResult(null);
                        setTargetPage((p) => Math.min(fileItem.pageCount, p + 1));
                      }}
                      aria-label="Next page"
                      className="inline-flex items-center justify-center w-7 h-7 rounded-md border border-slate-200 bg-white hover:bg-slate-100 disabled:opacity-40 cursor-pointer"
                    >
                      <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}
              </div>

              <div
                ref={previewContainerRef}
                className="relative mx-auto max-w-[300px] rounded-lg border border-slate-300 bg-white overflow-hidden select-none"
              >
                <PdfPageThumbnail
                  pdfDoc={pdfDoc}
                  pageNumber={targetPage}
                  width={300}
                  className="w-full aspect-[3/4] pointer-events-none"
                />

                {signatureDataUrl && (
                  <div
                    onPointerDown={startDragOverlay}
                    onPointerMove={moveDragOverlay}
                    onPointerUp={endDragOverlay}
                    onPointerCancel={endDragOverlay}
                    className="absolute border-2 border-dashed border-blue-600 bg-blue-50/20 rounded cursor-move touch-none p-0.5"
                    style={{
                      left: `${xRatio * 100}%`,
                      top: `${yRatio * 100}%`,
                      width: `${widthRatio * 100}%`,
                    }}
                  >
                    <img
                      src={signatureDataUrl}
                      alt="Placed signature preview"
                      draggable={false}
                      className="w-full h-auto block pointer-events-none"
                    />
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
                    Signed PDF Ready
                  </p>
                  <p className="text-sm text-slate-600 tabular-nums mt-0.5">
                    {result.fileName} · Signature placed on page {targetPage} ·{' '}
                    {formatFileSize(result.size)}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => triggerPdfDownload(result.bytes, result.fileName)}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white hover:bg-blue-700 transition-colors whitespace-nowrap shrink-0 min-h-[44px] cursor-pointer"
              >
                <Download className="w-4 h-4" aria-hidden="true" />
                <span>Download Signed PDF</span>
              </button>
            </div>
          ) : (
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-2">
              <p className="text-sm text-slate-500 tabular-nums">
                {signatureBytes
                  ? `Signature ready to embed on page ${targetPage}.`
                  : 'Draw or upload a signature first.'}
              </p>

              <button
                type="button"
                disabled={!signatureBytes || processing}
                onClick={handleExportSigned}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-6 py-3 text-sm font-semibold text-white shadow-sm hover:bg-blue-700 disabled:bg-slate-300 disabled:text-slate-500 transition-colors whitespace-nowrap shrink-0 min-h-[44px] cursor-pointer"
              >
                {processing ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                    <span>Signing PDF...</span>
                  </>
                ) : (
                  <span>Sign &amp; Export PDF</span>
                )}
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
