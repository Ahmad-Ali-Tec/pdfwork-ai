import { useEffect, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Download,
  FileText,
  Info,
  Loader2,
  RotateCcw,
} from 'lucide-react';
import type { PdfFileItem } from '../types/pdf';
import { formatFileSize, triggerBlobDownload, validateAndLoadPdf } from '../utils/pdfEngine';
import { convertPdfToDocx, type PdfToWordResult } from '../utils/pdfToWord';
import { DropZone } from './DropZone';

interface PdfToWordToolProps {
  initialFile: PdfFileItem | null;
  onFileLoaded?: (file: PdfFileItem) => void;
  onResetAll: () => void;
}

export function PdfToWordTool({
  initialFile,
  onFileLoaded,
  onResetAll,
}: PdfToWordToolProps) {
  const [fileItem, setFileItem] = useState<PdfFileItem | null>(initialFile);
  const [loadingFile, setLoadingFile] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [progress, setProgress] = useState<{ current: number; total: number } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<PdfToWordResult | null>(null);

  useEffect(() => {
    if (initialFile && initialFile.id !== fileItem?.id) {
      setFileItem(initialFile);
      setResult(null);
      setError(null);
      setProgress(null);
    }
  }, [initialFile, fileItem?.id]);

  const handleFileSelected = async (selected: File[]) => {
    const file = selected[0];
    if (!file) return;

    setError(null);
    setResult(null);
    setProgress(null);
    setLoadingFile(true);
    try {
      const item = await validateAndLoadPdf(file);
      setFileItem(item);
      onFileLoaded?.(item);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load the selected PDF.');
    } finally {
      setLoadingFile(false);
    }
  };

  const handleConvert = async () => {
    if (!fileItem) return;

    setError(null);
    setResult(null);
    setProcessing(true);
    setProgress({ current: 1, total: fileItem.pageCount });

    try {
      const converted = await convertPdfToDocx(fileItem, (current, total) => {
        setProgress({ current, total });
      });
      setResult(converted);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to convert PDF to DOCX.');
    } finally {
      setProcessing(false);
    }
  };

  const handleReset = () => {
    setFileItem(null);
    setResult(null);
    setError(null);
    setProgress(null);
    onResetAll();
  };

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-blue-200 bg-blue-50/70 p-4 flex items-start gap-3 text-xs sm:text-sm text-slate-700">
        <Info className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" aria-hidden="true" />
        <div className="space-y-1">
          <p className="font-semibold text-slate-900">
            Browser-side DOCX conversion · Layout limitations
          </p>
          <p>
            Extracts selectable text, headings, bold/italic styles, paragraphs, and page breaks into
            an editable Word (<code className="font-mono text-xs">.docx</code>) file locally. Complex
            multi-column grids, floating graphics, and embedded tables may reflow into sequential
            paragraphs. Scanned image-only PDFs are not converted here—use <strong>OCR PDF</strong>{' '}
            first.
          </p>
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-900"
        >
          <AlertCircle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" aria-hidden="true" />
          <div className="flex-1">
            <p className="font-semibold">PDF to Word conversion failed</p>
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
          title="Select a text-based PDF to convert to Word (.docx)"
          subtitle="Reconstructs headings, paragraphs, emphasis, and page breaks into an editable DOCX locally in your browser."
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

          {processing && progress && (
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-2.5">
              <div className="flex items-center justify-between text-sm">
                <span className="font-medium text-slate-800">
                  Extracting layout &amp; building DOCX...
                </span>
                <span className="text-slate-600 tabular-nums">
                  Page {progress.current} of {progress.total}
                </span>
              </div>
              <div className="h-2 w-full rounded-lg bg-slate-200 overflow-hidden">
                <div
                  className="h-full bg-blue-600 transition-all duration-150"
                  style={{
                    width: `${Math.min(100, Math.round((progress.current / progress.total) * 100))}%`,
                  }}
                />
              </div>
            </div>
          )}

          {result ? (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-start gap-3">
                <CheckCircle2
                  className="w-6 h-6 text-emerald-600 shrink-0 mt-0.5"
                  aria-hidden="true"
                />
                <div>
                  <p className="font-display font-semibold text-slate-900">
                    Editable Word Document Ready
                  </p>
                  <p className="text-sm text-slate-600 tabular-nums mt-0.5">
                    {result.fileName} · {result.pageCount} page{result.pageCount === 1 ? '' : 's'}{' '}
                    · {result.paragraphCount.toLocaleString()} paragraph
                    {result.paragraphCount === 1 ? '' : 's'} ·{' '}
                    {result.extractedCharacters.toLocaleString()} characters ·{' '}
                    {formatFileSize(result.blob.size)}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => triggerBlobDownload(result.blob, result.fileName)}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white hover:bg-blue-700 transition-colors whitespace-nowrap shrink-0 min-h-[44px] cursor-pointer"
              >
                <Download className="w-4 h-4" aria-hidden="true" />
                <span>Download DOCX</span>
              </button>
            </div>
          ) : (
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-2">
              <p className="text-sm text-slate-500">
                Best for digital PDFs, contracts, essays, and text reports with selectable text.
              </p>

              <button
                type="button"
                disabled={processing}
                onClick={handleConvert}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-6 py-3 text-sm font-semibold text-white shadow-sm hover:bg-blue-700 disabled:bg-slate-300 disabled:text-slate-500 transition-colors whitespace-nowrap shrink-0 min-h-[44px] cursor-pointer"
              >
                {processing ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                    <span>Converting to Word...</span>
                  </>
                ) : (
                  <>
                    <FileText className="w-4 h-4" aria-hidden="true" />
                    <span>Convert PDF to DOCX</span>
                  </>
                )}
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
