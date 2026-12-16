import { Clock, FileType, Info, Server } from 'lucide-react';
import type { ToolId } from '../types/pdf';

interface WordToPdfToolProps {
  onSelectTool?: (tool: ToolId) => void;
}

export function WordToPdfTool({ onSelectTool }: WordToPdfToolProps) {
  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-slate-200 bg-slate-50 p-6 sm:p-8 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-blue-100 text-blue-700 flex items-center justify-center shrink-0">
              <FileType className="w-5 h-5" aria-hidden="true" />
            </div>
            <div>
              <h3 className="font-display text-xl font-bold text-slate-900">
                Word to PDF (.docx to .pdf)
              </h3>
              <p className="text-sm text-slate-600">
                High-fidelity Word pagination and style conversion
              </p>
            </div>
          </div>

          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-700">
            <Clock className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Coming Soon</span>
          </span>
        </div>

        <p className="text-sm sm:text-base text-slate-700 leading-relaxed max-w-3xl">
          PDFWork AI does not currently offer client-side Word to PDF conversion because reliable
          DOCX rendering requires preserving page breaks, margins, headers/footers, embedded fonts,
          and multi-column tables without losing layout integrity.
        </p>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-1.5">
            <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
              <Info className="w-4 h-4 text-blue-600 shrink-0" aria-hidden="true" />
              <span>Why not basic text extraction?</span>
            </div>
            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
              Stripping plain text from a Word file or screenshotting simplified HTML destroys page
              geometry, tables, and typography. We keep this tool marked Coming Soon until full
              layout parity is supported.
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-1.5">
            <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
              <Server className="w-4 h-4 text-blue-600 shrink-0" aria-hidden="true" />
              <span>Engine requirement</span>
            </div>
            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
              Accurate DOCX-to-PDF rendering requires a dedicated LibreOffice or headless typesetting
              conversion worker configured alongside opt-in document handling.
            </p>
          </div>
        </div>

        {onSelectTool && (
          <div className="pt-2 flex flex-wrap items-center gap-4 text-sm">
            <span className="text-slate-600">Available right now:</span>
            <button
              type="button"
              onClick={() => onSelectTool('pdf-to-word')}
              className="font-semibold text-blue-600 hover:text-blue-700 underline cursor-pointer"
            >
              Try PDF to Word (.docx)
            </button>
            <button
              type="button"
              onClick={() => onSelectTool('jpg-to-pdf')}
              className="font-semibold text-blue-600 hover:text-blue-700 underline cursor-pointer"
            >
              Try JPG to PDF
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
