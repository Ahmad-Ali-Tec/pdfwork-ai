import { useEffect, useRef, useState } from 'react';
import type { PDFDocumentProxy } from 'pdfjs-dist';
import { renderPdfPageToCanvas } from '../utils/pdfPreview';

interface PdfPageThumbnailProps {
  pdfDoc: PDFDocumentProxy | null;
  pageNumber: number;
  width?: number;
  extraRotation?: number;
  className?: string;
}

export function PdfPageThumbnail({
  pdfDoc,
  pageNumber,
  width = 160,
  extraRotation = 0,
  className = '',
}: PdfPageThumbnailProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [rendered, setRendered] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!pdfDoc || !canvas) {
      setRendered(false);
      return;
    }

    const controller = new AbortController();
    setRendered(false);

    void renderPdfPageToCanvas(
      pdfDoc,
      pageNumber,
      canvas,
      width,
      extraRotation,
      controller.signal
    ).then((completed) => {
      if (completed && !controller.signal.aborted) {
        setRendered(true);
      }
    });

    return () => {
      controller.abort();
    };
  }, [pdfDoc, pageNumber, width, extraRotation]);

  return (
    <div
      className={`relative flex items-center justify-center bg-slate-100 overflow-hidden p-1 ${className}`}
    >
      {!rendered && (
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-slate-100 animate-pulse"
        />
      )}
      <canvas
        ref={canvasRef}
        className={`block w-auto h-auto max-w-full max-h-full transition-opacity duration-150 ${
          rendered ? 'opacity-100' : 'opacity-0'
        }`}
      />
    </div>
  );
}
