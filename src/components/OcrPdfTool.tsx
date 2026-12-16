import { useEffect, useMemo, useRef, useState } from 'react';
import { createWorker, type Worker } from 'tesseract.js';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Copy,
  Download,
  FileSearch,
  Info,
  Loader2,
  RotateCcw,
} from 'lucide-react';
import type {
  OcrLanguage,
  OcrPageResult,
  OcrPageWordBox,
  PdfFileItem,
  ProcessedPdfResult,
} from '../types/pdf';
import {
  formatFileSize,
  parsePageRanges,
  triggerBlobDownload,
  triggerPdfDownload,
  validateAndLoadPdf,
} from '../utils/pdfEngine';
import { buildSearchablePdfFromOcr } from '../utils/pdfAdvanced';
import { loadPdfJsDocument } from '../utils/pdfPreview';
import { DropZone } from './DropZone';

interface OcrPdfToolProps {
  initialFile: PdfFileItem | null;
  onFileLoaded?: (file: PdfFileItem) => void;
  onResetAll: () => void;
}

const LANGUAGES: Array<{ code: OcrLanguage; label: string; note: string }> = [
  { code: 'eng', label: 'English', note: 'Text extraction + searchable PDF' },
  { code: 'urd', label: 'Urdu (Prepared)', note: 'RTL text extraction (.txt)' },
  { code: 'ara', label: 'Arabic (Prepared)', note: 'RTL text extraction (.txt)' },
];

export function OcrPdfTool({
  initialFile,
  onFileLoaded,
  onResetAll,
}: OcrPdfToolProps) {
  const [fileItem, setFileItem] = useState<PdfFileItem | null>(initialFile);
  const [language, setLanguage] = useState<OcrLanguage>('eng');
  const [scope, setScope] = useState<'all' | 'range'>('all');
  const [rangeInput, setRangeInput] = useState('1');

  const [loadingFile, setLoadingFile] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [statusLabel, setStatusLabel] = useState('');
  const [progressPct, setProgressPct] = useState(0);
  const [error, setError] = useState<string | null>(null);

  const [extractedText, setExtractedText] = useState('');
  const [searchablePdf, setSearchablePdf] = useState<ProcessedPdfResult | null>(null);
  const [copied, setCopied] = useState(false);

  const workerRef = useRef<Worker | null>(null);
  const cancelledRef = useRef(false);

  useEffect(() => {
    return () => {
      cancelledRef.current = true;
      if (workerRef.current) {
        void workerRef.current.terminate();
      }
    };
  }, []);

  useEffect(() => {
    if (initialFile && initialFile.id !== fileItem?.id) {
      setFileItem(initialFile);
      setRangeInput(initialFile.pageCount > 1 ? `1-${Math.min(5, initialFile.pageCount)}` : '1');
      setExtractedText('');
      setSearchablePdf(null);
      setError(null);
    }
  }, [initialFile, fileItem?.id]);

  const parsedRange = useMemo(() => {
    if (!fileItem) return { pages: [] as number[], error: undefined };
    if (scope === 'all') {
      return {
        pages: Array.from({ length: fileItem.pageCount }, (_, i) => i + 1),
        error: undefined,
      };
    }
    return parsePageRanges(rangeInput, fileItem.pageCount);
  }, [fileItem, scope, rangeInput]);

  const handleFileSelected = async (selected: File[]) => {
    const file = selected[0];
    if (!file) return;

    setError(null);
    setExtractedText('');
    setSearchablePdf(null);
    setLoadingFile(true);
    try {
      const item = await validateAndLoadPdf(file);
      setFileItem(item);
      setRangeInput(item.pageCount > 1 ? `1-${Math.min(5, item.pageCount)}` : '1');
      onFileLoaded?.(item);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load the selected PDF.');
    } finally {
      setLoadingFile(false);
    }
  };

  const handleCancelOcr = () => {
    cancelledRef.current = true;
    if (workerRef.current) {
      void workerRef.current.terminate();
      workerRef.current = null;
    }
    setProcessing(false);
    setStatusLabel('');
    setProgressPct(0);
  };

  const handleRunOcr = async () => {
    if (!fileItem) return;
    if (parsedRange.error || parsedRange.pages.length === 0) {
      setError(parsedRange.error ?? 'Select valid pages for OCR.');
      return;
    }

    setError(null);
    setExtractedText('');
    setSearchablePdf(null);
    setProcessing(true);
    setProgressPct(0);
    setStatusLabel('Initializing Tesseract OCR engine...');
    cancelledRef.current = false;

    let pdfJsDoc = null;
    let activeWorker: Worker | null = null;
    let currentIndex = 0;
    const targetPages = parsedRange.pages;

    try {
      activeWorker = await createWorker(language, 1, {
        logger: (msg) => {
          if (cancelledRef.current) return;
          if (msg.status === 'recognizing text') {
            const pageWeight = 1 / targetPages.length;
            const overall = (currentIndex + msg.progress) * pageWeight * 100;
            setProgressPct(Math.min(99, Math.round(overall)));
            setStatusLabel(
              `Recognizing page ${currentIndex + 1} of ${targetPages.length}...`
            );
          } else if (msg.status) {
            setStatusLabel(`Loading OCR engine (${msg.status})...`);
          }
        },
      });
      workerRef.current = activeWorker;

      if (cancelledRef.current) return;

      pdfJsDoc = await loadPdfJsDocument(fileItem.bytes);
      const ocrPages: OcrPageResult[] = [];
      const textSections: string[] = [];

      for (let i = 0; i < targetPages.length; i++) {
        if (cancelledRef.current) return;
        currentIndex = i;
        const pageNum = targetPages[i];
        setStatusLabel(`Rendering page ${pageNum} (${i + 1} of ${targetPages.length})...`);

        const page = await pdfJsDoc.getPage(pageNum);
        const viewport = page.getViewport({ scale: 2.0 });
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.floor(viewport.width));
        canvas.height = Math.max(1, Math.floor(viewport.height));

        const ctx = canvas.getContext('2d');
        if (!ctx) throw new Error('Canvas 2D context is unavailable.');

        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        await page.render({ canvasContext: ctx, canvas, viewport }).promise;

        if (cancelledRef.current) return;

        const { data } = await activeWorker.recognize(
          canvas,
          {},
          { text: true, blocks: true }
        );

        const words: OcrPageWordBox[] = [];
        for (const block of data.blocks ?? []) {
          for (const para of block.paragraphs ?? []) {
            for (const line of para.lines ?? []) {
              for (const word of line.words ?? []) {
                if (word.text.trim()) {
                  words.push({
                    text: word.text,
                    x0: word.bbox.x0,
                    y0: word.bbox.y0,
                    x1: word.bbox.x1,
                    y1: word.bbox.y1,
                  });
                }
              }
            }
          }
        }

        const pageText = (data.text || '').trim();
        textSections.push(`--- Page ${pageNum} ---\n${pageText || '(No text detected)'}`);
        ocrPages.push({
          pageNumber: pageNum,
          text: pageText,
          canvasWidth: canvas.width,
          canvasHeight: canvas.height,
          words,
        });
      }

      if (cancelledRef.current) return;

      setExtractedText(textSections.join('\n\n'));

      if (language === 'eng') {
        setStatusLabel('Building searchable PDF...');
        const { result } = await buildSearchablePdfFromOcr(fileItem, ocrPages);
        setSearchablePdf(result);
      }
      setProgressPct(100);
    } catch (err) {
      if (!cancelledRef.current) {
        setError(
          err instanceof Error
            ? `OCR failed: ${err.message}`
            : 'OCR failed. Ensure your network connection can load Tesseract language data on first run.'
        );
      }
    } finally {
      if (pdfJsDoc) {
        void pdfJsDoc.loadingTask.destroy();
      }
      if (activeWorker) {
        void activeWorker.terminate();
        workerRef.current = null;
      }
      setProcessing(false);
    }
  };

  const handleCopyText = async () => {
    if (!extractedText) return;
    try {
      await navigator.clipboard.writeText(extractedText);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard fallback ignored
    }
  };

  const handleDownloadText = () => {
    if (!extractedText || !fileItem) return;
    const blob = new Blob([extractedText], { type: 'text/plain;charset=utf-8' });
    const baseName = fileItem.name.replace(/\.pdf$/i, '');
    triggerBlobDownload(blob, `${baseName}_ocr_${language}.txt`);
  };

  const handleReset = () => {
    handleCancelOcr();
    setFileItem(null);
    setExtractedText('');
    setSearchablePdf(null);
    setError(null);
    onResetAll();
  };

  const isRtl = language === 'urd' || language === 'ara';

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-blue-200 bg-blue-50/70 p-4 flex items-start gap-3 text-xs sm:text-sm text-slate-700">
        <Info className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" aria-hidden="true" />
        <p>
          <span className="font-semibold text-slate-900">Local Browser OCR (Tesseract.js):</span>{' '}
          Page images are processed locally on your device. First-time runs fetch language
          traineddata from the Tesseract CDN into browser cache. English generates both extracted
          text and a searchable PDF; Urdu and Arabic output RTL extracted text (.txt).
        </p>
      </div>

      {error && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-900"
        >
          <AlertCircle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" aria-hidden="true" />
          <div className="flex-1">
            <p className="font-semibold">OCR processing error</p>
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
          title="Select a scanned PDF for OCR"
          subtitle="Recognize text from scanned PDF pages locally using Tesseract.js, preview or download extracted text, and create a searchable PDF."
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

          <div className="grid gap-6 md:grid-cols-2">
            <div>
              <span className="block text-sm font-medium text-slate-800 mb-2">
                Document language
              </span>
              <div className="grid gap-2 sm:grid-cols-3">
                {LANGUAGES.map((lang) => (
                  <button
                    key={lang.code}
                    type="button"
                    disabled={processing}
                    onClick={() => {
                      setExtractedText('');
                      setSearchablePdf(null);
                      setLanguage(lang.code);
                    }}
                    className={`rounded-xl border p-3 text-left transition-colors cursor-pointer ${
                      language === lang.code
                        ? 'border-blue-600 bg-blue-50/70 ring-1 ring-blue-600'
                        : 'border-slate-300 bg-white hover:bg-slate-50'
                    }`}
                  >
                    <p className="text-sm font-semibold text-slate-900">{lang.label}</p>
                    <p className="text-[11px] text-slate-500 mt-0.5">{lang.note}</p>
                  </button>
                ))}
              </div>
            </div>

            <div>
              <span className="block text-sm font-medium text-slate-800 mb-2">
                Pages to scan
              </span>
              <div className="inline-flex rounded-xl bg-slate-100 p-1 w-full sm:w-auto">
                <button
                  type="button"
                  disabled={processing}
                  onClick={() => setScope('all')}
                  className={`flex-1 sm:flex-none rounded-lg px-4 py-2 text-sm font-medium transition-colors cursor-pointer ${
                    scope === 'all'
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  All Pages ({fileItem.pageCount})
                </button>
                <button
                  type="button"
                  disabled={processing}
                  onClick={() => setScope('range')}
                  className={`flex-1 sm:flex-none rounded-lg px-4 py-2 text-sm font-medium transition-colors cursor-pointer ${
                    scope === 'range'
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Page Range
                </button>
              </div>

              {scope === 'range' && (
                <div className="mt-2.5">
                  <input
                    type="text"
                    disabled={processing}
                    value={rangeInput}
                    onChange={(e) => setRangeInput(e.target.value)}
                    placeholder="e.g. 1-3, 5"
                    aria-label="Pages to scan"
                    className="w-full rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-mono text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                  />
                  {parsedRange.error && (
                    <p className="mt-1 text-xs text-red-600">{parsedRange.error}</p>
                  )}
                </div>
              )}
            </div>
          </div>

          {processing && (
            <div className="rounded-xl border border-blue-200 bg-blue-50/70 p-4 space-y-2.5">
              <div className="flex items-center justify-between gap-4 text-sm">
                <span className="font-medium text-slate-800 flex items-center gap-2">
                  <Loader2 className="w-4 h-4 animate-spin text-blue-600" aria-hidden="true" />
                  <span>{statusLabel || 'Running OCR...'}</span>
                </span>
                <div className="flex items-center gap-3">
                  <span className="font-mono text-xs text-slate-600 tabular-nums">
                    {progressPct}%
                  </span>
                  <button
                    type="button"
                    onClick={handleCancelOcr}
                    className="text-xs font-semibold text-blue-700 hover:text-blue-900 underline cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
              </div>
              <div className="h-2 w-full rounded-full bg-blue-100 overflow-hidden">
                <div
                  className="h-full bg-blue-600 transition-all duration-150"
                  style={{ width: `${progressPct}%` }}
                />
              </div>
            </div>
          )}

          {extractedText && (
            <div className="space-y-4">
              <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-start gap-3">
                  <CheckCircle2
                    className="w-6 h-6 text-emerald-600 shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
                  <div>
                    <p className="font-display font-semibold text-slate-900">
                      OCR Complete
                    </p>
                    <p className="text-sm text-slate-600 tabular-nums mt-0.5">
                      Recognized {parsedRange.pages.length} page
                      {parsedRange.pages.length === 1 ? '' : 's'} ·{' '}
                      {extractedText.length.toLocaleString()} characters
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    onClick={handleCopyText}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                  >
                    {copied ? (
                      <>
                        <Check className="w-4 h-4 text-emerald-600" aria-hidden="true" />
                        <span>Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-4 h-4" aria-hidden="true" />
                        <span>Copy Text</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={handleDownloadText}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                  >
                    <Download className="w-4 h-4 text-blue-600" aria-hidden="true" />
                    <span>Download .txt</span>
                  </button>

                  {searchablePdf && (
                    <button
                      type="button"
                      onClick={() =>
                        triggerPdfDownload(searchablePdf.bytes, searchablePdf.fileName)
                      }
                      className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 cursor-pointer"
                    >
                      <Download className="w-4 h-4" aria-hidden="true" />
                      <span>Download Searchable PDF</span>
                    </button>
                  )}
                </div>
              </div>

              <div>
                <label
                  htmlFor="ocr-text-preview"
                  className="block text-sm font-medium text-slate-800 mb-1.5"
                >
                  Extracted text preview
                </label>
                <textarea
                  id="ocr-text-preview"
                  readOnly
                  dir={isRtl ? 'rtl' : 'ltr'}
                  rows={10}
                  value={extractedText}
                  className="w-full rounded-xl border border-slate-300 bg-slate-50 p-4 text-sm text-slate-900 font-sans leading-relaxed focus:outline-none"
                />
              </div>
            </div>
          )}

          {!processing && (
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-2">
              <p className="text-sm text-slate-500 tabular-nums">
                Scanning {parsedRange.pages.length} page
                {parsedRange.pages.length === 1 ? '' : 's'} in{' '}
                {LANGUAGES.find((l) => l.code === language)?.label}.
              </p>

              <button
                type="button"
                disabled={Boolean(parsedRange.error) || parsedRange.pages.length === 0}
                onClick={handleRunOcr}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-6 py-3 text-sm font-semibold text-white shadow-sm hover:bg-blue-700 disabled:bg-slate-300 disabled:text-slate-500 transition-colors whitespace-nowrap shrink-0 min-h-[44px] cursor-pointer"
              >
                <FileSearch className="w-4 h-4" aria-hidden="true" />
                <span>{extractedText ? 'Re-run OCR' : 'Start OCR Scan'}</span>
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
