import { useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  ChevronDown,
  FileImage,
  FileOutput,
  FilePlus2,
  FileSearch,
  FileText,
  FileType,
  FileUp,
  Hash,
  Layers,
  LayoutGrid,
  Lock,
  Minimize2,
  PenTool,
  RotateCw,
  Scissors,
  Sparkles,
  Stamp,
  Trash2,
  Users,
} from 'lucide-react';
import type { PdfFileItem, ToolId } from '../types/pdf';
import { formatFileSize, validateAndLoadPdf } from '../utils/pdfEngine';
import { DropZone } from './DropZone';
import { MergeTool } from './MergeTool';
import { SplitTool } from './SplitTool';
import { RotateTool } from './RotateTool';
import { DeletePagesTool } from './DeletePagesTool';
import { ExtractPagesTool } from './ExtractPagesTool';
import { OrganizePdfTool } from './OrganizePdfTool';
import { PdfToJpgTool } from './PdfToJpgTool';
import { JpgToPdfTool } from './JpgToPdfTool';
import { WatermarkTool } from './WatermarkTool';
import { PageNumbersTool } from './PageNumbersTool';
import { CompressPdfTool } from './CompressPdfTool';
import { SignPdfTool } from './SignPdfTool';
import { OcrPdfTool } from './OcrPdfTool';
import { ProtectPdfTool } from './ProtectPdfTool';
import { PdfToWordTool } from './PdfToWordTool';
import { WordToPdfTool } from './WordToPdfTool';

interface HomepageProps {
  activeTool: ToolId | null;
  onSelectTool: (tool: ToolId | null) => void;
}

const TOOL_TABS: Array<{ id: ToolId; label: string; icon: typeof Layers }> = [
  { id: 'merge', label: 'Merge PDF', icon: Layers },
  { id: 'split', label: 'Split PDF', icon: Scissors },
  { id: 'rotate', label: 'Rotate PDF', icon: RotateCw },
  { id: 'delete-pages', label: 'Delete Pages', icon: Trash2 },
  { id: 'extract-pages', label: 'Extract Pages', icon: FileOutput },
  { id: 'organize-pages', label: 'Organize PDF', icon: LayoutGrid },
  { id: 'pdf-to-jpg', label: 'PDF to JPG', icon: FileImage },
  { id: 'jpg-to-pdf', label: 'JPG to PDF', icon: FileUp },
  { id: 'watermark', label: 'Watermark', icon: Stamp },
  { id: 'page-numbers', label: 'Page Numbers', icon: Hash },
  { id: 'compress', label: 'Compress PDF', icon: Minimize2 },
  { id: 'sign', label: 'Sign PDF', icon: PenTool },
  { id: 'ocr', label: 'OCR PDF', icon: FileSearch },
  { id: 'protect', label: 'Protect PDF', icon: Lock },
  { id: 'pdf-to-word', label: 'PDF to Word', icon: FileText },
];

const ADDITIONAL_TOOLS: Array<{
  id: ToolId;
  title: string;
  description: string;
  cta: string;
  icon: typeof Layers;
}> = [
  {
    id: 'delete-pages',
    title: 'Delete PDF Pages',
    description:
      'Select unwanted page thumbnails or enter page ranges to remove them and export a clean PDF.',
    cta: 'Open Delete Pages',
    icon: Trash2,
  },
  {
    id: 'extract-pages',
    title: 'Extract PDF Pages',
    description:
      'Pick specific page thumbnails or enter custom ranges to extract selected pages into a new file.',
    cta: 'Open Extract Pages',
    icon: FileOutput,
  },
  {
    id: 'organize-pages',
    title: 'Organize PDF',
    description:
      'Drag and drop page thumbnails to reorder pages in any sequence, reverse order, and save.',
    cta: 'Open Organize PDF',
    icon: LayoutGrid,
  },
  {
    id: 'pdf-to-jpg',
    title: 'PDF to JPG',
    description:
      'Render every PDF page as a high-quality JPG image and download individually or together as a ZIP.',
    cta: 'Open PDF to JPG',
    icon: FileImage,
  },
  {
    id: 'jpg-to-pdf',
    title: 'JPG to PDF',
    description:
      'Upload multiple JPG images, arrange their sequence, pick a page size, and create one PDF.',
    cta: 'Open JPG to PDF',
    icon: FileUp,
  },
  {
    id: 'watermark',
    title: 'Add Watermark',
    description:
      'Stamp custom text watermarks across every page with live font size, opacity, rotation, and position controls.',
    cta: 'Open Watermark',
    icon: Stamp,
  },
  {
    id: 'page-numbers',
    title: 'Page Numbers',
    description:
      'Insert formatted page numbers at any top or bottom position with a customizable starting number.',
    cta: 'Open Page Numbers',
    icon: Hash,
  },
];

const ADVANCED_TOOLS: Array<{
  id: ToolId;
  title: string;
  description: string;
  cta: string;
  icon: typeof Layers;
  comingSoon?: boolean;
}> = [
  {
    id: 'compress',
    title: 'Compress PDF',
    description:
      'Choose low, medium, or high compression to optimize embedded images and object streams with transparent file size comparisons.',
    cta: 'Open Compress PDF',
    icon: Minimize2,
  },
  {
    id: 'sign',
    title: 'Sign PDF',
    description:
      'Draw a signature on mouse or touchscreens, or upload a PNG/JPG image, reposition and resize it interactively, and export.',
    cta: 'Open Sign PDF',
    icon: PenTool,
  },
  {
    id: 'ocr',
    title: 'OCR PDF',
    description:
      'Recognize text from scanned PDF pages using Tesseract.js with English searchable PDFs plus Urdu and Arabic text extraction.',
    cta: 'Open OCR PDF',
    icon: FileSearch,
  },
  {
    id: 'protect',
    title: 'Protect PDF',
    description:
      'Apply genuine RC4 128-bit password encryption and reader permissions directly in your browser—no fake locks.',
    cta: 'Open Protect PDF',
    icon: Lock,
  },
  {
    id: 'pdf-to-word',
    title: 'PDF to Word',
    description:
      'Convert text-based PDFs into editable .docx files preserving headings, paragraphs, bold/italic styles, and page breaks.',
    cta: 'Open PDF to Word',
    icon: FileText,
  },
  {
    id: 'word-to-pdf',
    title: 'Word to PDF',
    description:
      'High-fidelity DOCX-to-PDF rendering preserving complex Word tables, margins, headers, and typography.',
    cta: 'View Requirements',
    icon: FileType,
    comingSoon: true,
  },
];


const FAQ_ITEMS = [
  {
    q: 'Is PDFWork AI free to use?',
    a: 'Yes. PDFWork AI provides free online PDF tools. You can use the available PDF features without paying for a subscription or purchasing credits.',
  },
  {
    q: 'Are there any usage limits or credit deductions?',
    a: 'No. PDFWork AI is designed for free, unlimited use. Using the available PDF tools does not deduct credits from your displayed account balance.',
  },
  {
    q: 'Which PDF tools are available on PDFWork AI?',
    a: 'You can merge, split, rotate, delete, extract, and organize PDF pages; convert PDF to JPG and JPG to PDF; add watermarks and page numbers; compress, sign, protect, and perform OCR on PDFs; and convert PDF files to Word.',
  },
  {
    q: 'Are my PDF files uploaded to a server?',
    a: 'No. The available PDF tools process your documents locally inside your browser. Your documents stay on your device.',
  },
  {
    q: 'How do I use the free online PDF tools?',
    a: 'Choose a PDF tool, select or upload your document in the workspace, adjust the available settings, and process your file. You can then download the resulting document.',
  },
  {
    q: 'Does Sign PDF create a certificate-backed digital signature?',
    a: 'No. Sign PDF embeds a visual signature image, drawn or uploaded by you, onto your chosen PDF page. It does not apply cryptographic X.509 certificate-backed digital signatures.',
  },
  {
    q: 'Which languages and outputs does OCR PDF support?',
    a: 'OCR PDF runs Tesseract.js locally in your browser. English supports text extraction and a searchable PDF layer; Urdu and Arabic support right-to-left text preview and TXT downloads.',
  },
  {
    q: 'How does Protect PDF encrypt documents, and why is Word to PDF Coming Soon?',
    a: 'Protect PDF applies RC4 128-bit ISO 32000 encryption locally in your browser. Word to PDF is marked Coming Soon because preserving exact Word layout, tables, and headers requires a dedicated layout engine.',
  },
  {
    q: 'When will AI Document Assistant, WorkMate, and Document Creator launch?',
    a: 'Those workspace modules are marked Coming Soon while we work to make the document utilities fast, transparent, and dependable.',
  },
];

export function Homepage({ activeTool, onSelectTool }: HomepageProps) {
  const [sharedFiles, setSharedFiles] = useState<PdfFileItem[]>([]);
  const [quickError, setQuickError] = useState<string | null>(null);
  const [quickLoading, setQuickLoading] = useState(false);
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0);

  const handleQuickUpload = async (selectedFiles: File[]) => {
    setQuickError(null);
    setQuickLoading(true);

    const loaded: PdfFileItem[] = [];
    const errors: string[] = [];

    for (const file of selectedFiles) {
      try {
        const item = await validateAndLoadPdf(file);
        loaded.push(item);
      } catch (err) {
        errors.push(err instanceof Error ? err.message : `Failed to read ${file.name}.`);
      }
    }

    setQuickLoading(false);

    if (errors.length > 0) {
      setQuickError(errors.join(' '));
    }

    if (loaded.length >= 2) {
      setSharedFiles(loaded);
      onSelectTool('merge');
    } else if (loaded.length === 1) {
      setSharedFiles(loaded);
      onSelectTool('split');
    }
  };

  const handleResetWorkspace = () => {
    setSharedFiles([]);
    setQuickError(null);
  };

  const openToolFromCard = (tool: ToolId) => {
    onSelectTool(tool);
    document.getElementById('pdf-workspace')?.scrollIntoView({ behavior: 'smooth' });
  };

  const singleFile = sharedFiles.length > 0 ? sharedFiles[0] : null;

  return (
    <main>
      {/* Hero + Large Interactive PDF Workspace */}
      <section className="pt-12 pb-16 sm:pt-16 sm:pb-20">
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <div className="max-w-3xl mx-auto text-center">
            <p className="text-sm font-medium text-blue-300 tracking-wide">
              Smart Documents. Smarter Work.
            </p>
            <h1
              className="mt-3 font-display font-bold text-white tracking-tight leading-[1.1] [text-wrap:balance]"
              style={{ fontSize: 'clamp(2.25rem, 4.3vw, 3.65rem)' }}
            >
              Your Documents. Your Tools. One Smart Workspace.
            </h1>
            <p className="mt-5 text-base sm:text-lg text-slate-300 leading-relaxed max-w-2xl mx-auto">
              Merge, split, rotate, organize, convert, watermark, and number PDFs in seconds.
              Everything runs locally inside your browser with live page previews and zero server
              uploads.
            </p>
          </div>
<h1
  className="mt-3 font-display font-bold text-white tracking-tight leading-[1.1] [text-wrap:balance]"
  style={{ fontSize: 'clamp(2.25rem, 4.3vw, 3.65rem)' }}
>
  Free Online PDF Tools – Compress, Merge, Convert & Organize PDFs
</h1>
<p className="mt-5 text-base sm:text-lg text-slate-300 leading-relaxed max-w-2xl mx-auto">
  Use PDFWork AI to compress, merge, split, convert, sign, protect, and organize PDF files online.
  Enjoy free PDF tools in one simple workspace, with document processing directly in your browser.
</p>


          {/* Large PDF Upload & Tool Workspace Surface */}
          <div
            id="pdf-workspace"
            className="mt-10 rounded-2xl bg-white text-slate-900 border border-slate-200 shadow-xl overflow-hidden scroll-mt-24"
          >
            {/* Workspace Tool Tabs */}
            <div className="border-b border-slate-200 bg-slate-50/80 px-4 sm:px-6 py-3 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div
                  role="tablist"
                  aria-label="PDF Tools"
                  className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-1.5 bg-slate-200/70 p-1 rounded-xl w-full sm:w-auto"
                >
                  <button
                    type="button"
                    role="tab"
                    aria-selected={activeTool === null}
                    onClick={() => onSelectTool(null)}
                    className={`rounded-lg px-3 py-2 text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      activeTool === null
                        ? 'bg-white text-slate-900 shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Quick Upload
                  </button>

                  {TOOL_TABS.map((tab) => {
                    const Icon = tab.icon;
                    const isActive = activeTool === tab.id;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        role="tab"
                        aria-selected={isActive}
                        onClick={() => onSelectTool(tab.id)}
                        className={`inline-flex items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                          isActive
                            ? 'bg-white text-blue-700 shadow-sm'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        <span>{tab.label}</span>
                      </button>
                    );
                  })}
                </div>

                {singleFile &&
                  activeTool !== null &&
                  activeTool !== 'jpg-to-pdf' &&
                  activeTool !== 'word-to-pdf' && (
                    <p className="text-xs text-slate-500 tabular-nums hidden lg:block">
                      Loaded: {singleFile.name} · {formatFileSize(singleFile.size)}
                    </p>
                  )}
              </div>
            </div>

            <div className="p-5 sm:p-8">
              {activeTool === null && (
                <div className="space-y-5">
                  {quickError && (
                    <div
                      role="alert"
                      className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-900"
                    >
                      <AlertCircle
                        className="w-5 h-5 text-red-600 shrink-0 mt-0.5"
                        aria-hidden="true"
                      />
                      <div className="flex-1">
                        <p className="font-semibold">File validation failed</p>
                        <p className="mt-0.5 text-red-800">{quickError}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setQuickError(null)}
                        className="text-xs font-medium text-red-700 hover:text-red-900 underline whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        Dismiss
                      </button>
                    </div>
                  )}

                  <DropZone
                    multiple
                    isLoading={quickLoading}
                    title="Drop your PDF files here to begin"
                    subtitle="Upload multiple PDFs to launch Merge PDF automatically, or drop a single PDF to split, organize, convert, watermark, or number pages."
                    buttonLabel="Select PDF File(s)"
                    onFilesSelected={handleQuickUpload}
                  />
                </div>
              )}

              {activeTool === 'merge' && (
                <MergeTool
                  initialFiles={sharedFiles}
                  onResetAll={handleResetWorkspace}
                />
              )}

              {activeTool === 'split' && (
                <SplitTool
                  initialFile={singleFile}
                  onFileLoaded={(item) => setSharedFiles([item])}
                  onResetAll={handleResetWorkspace}
                />
              )}

              {activeTool === 'rotate' && (
                <RotateTool
                  initialFile={singleFile}
                  onFileLoaded={(item) => setSharedFiles([item])}
                  onResetAll={handleResetWorkspace}
                />
              )}

              {activeTool === 'delete-pages' && (
                <DeletePagesTool
                  initialFile={singleFile}
                  onFileLoaded={(item) => setSharedFiles([item])}
                  onResetAll={handleResetWorkspace}
                />
              )}

              {activeTool === 'extract-pages' && (
                <ExtractPagesTool
                  initialFile={singleFile}
                  onFileLoaded={(item) => setSharedFiles([item])}
                  onResetAll={handleResetWorkspace}
                />
              )}

              {activeTool === 'organize-pages' && (
                <OrganizePdfTool
                  initialFile={singleFile}
                  onFileLoaded={(item) => setSharedFiles([item])}
                  onResetAll={handleResetWorkspace}
                />
              )}

              {activeTool === 'pdf-to-jpg' && (
                <PdfToJpgTool
                  initialFile={singleFile}
                  onFileLoaded={(item) => setSharedFiles([item])}
                  onResetAll={handleResetWorkspace}
                />
              )}

              {activeTool === 'jpg-to-pdf' && (
                <JpgToPdfTool onResetAll={handleResetWorkspace} />
              )}

              {activeTool === 'watermark' && (
                <WatermarkTool
                  initialFile={singleFile}
                  onFileLoaded={(item) => setSharedFiles([item])}
                  onResetAll={handleResetWorkspace}
                />
              )}

              {activeTool === 'page-numbers' && (
                <PageNumbersTool
                  initialFile={singleFile}
                  onFileLoaded={(item) => setSharedFiles([item])}
                  onResetAll={handleResetWorkspace}
                />
              )}

              {activeTool === 'compress' && (
                <CompressPdfTool
                  initialFile={singleFile}
                  onFileLoaded={(item) => setSharedFiles([item])}
                  onResetAll={handleResetWorkspace}
                />
              )}

              {activeTool === 'sign' && (
                <SignPdfTool
                  initialFile={singleFile}
                  onFileLoaded={(item) => setSharedFiles([item])}
                  onResetAll={handleResetWorkspace}
                />
              )}

              {activeTool === 'ocr' && (
                <OcrPdfTool
                  initialFile={singleFile}
                  onFileLoaded={(item) => setSharedFiles([item])}
                  onResetAll={handleResetWorkspace}
                />
              )}

              {activeTool === 'protect' && (
                <ProtectPdfTool
                  initialFile={singleFile}
                  onFileLoaded={(item) => setSharedFiles([item])}
                  onResetAll={handleResetWorkspace}
                />
              )}

              {activeTool === 'pdf-to-word' && (
                <PdfToWordTool
                  initialFile={singleFile}
                  onFileLoaded={(item) => setSharedFiles([item])}
                  onResetAll={handleResetWorkspace}
                />
              )}

              {activeTool === 'word-to-pdf' && (
                <WordToPdfTool onSelectTool={onSelectTool} />
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Popular PDF Tools + Expanded Toolkit */}
      <section
        id="popular-tools"
        className="py-16 sm:py-20 bg-[#0D1730] border-t border-slate-800/80 scroll-mt-16"
      >
        <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-12">
          <div>
            <div className="max-w-2xl">
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-white tracking-tight">
                Popular PDF Tools
              </h2>
              <p className="mt-3 text-base text-slate-300 leading-relaxed">
                Every core operation executes directly in your browser with instant visual previews
                and validated outputs.
              </p>
            </div>

            <div className="mt-10 grid gap-6 md:grid-cols-3">
              <article className="rounded-2xl bg-white text-slate-900 border border-slate-200 p-6 flex flex-col justify-between">
                <div>
                  <div className="w-11 h-11 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
                    <Layers className="w-5 h-5" aria-hidden="true" />
                  </div>
                  <h3 className="mt-5 font-display text-xl font-bold text-slate-900">
                    Merge PDF
                  </h3>
                  <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                    Combine two or more PDF documents into a single file. Reorder documents via drag
                    or arrow controls before merging.
                  </p>
                </div>
                <div className="mt-6 pt-4 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => openToolFromCard('merge')}
                    className="inline-flex items-center gap-2 text-sm font-semibold text-blue-600 hover:text-blue-700 cursor-pointer"
                  >
                    <span>Open Merge PDF</span>
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>
              </article>

              <article className="rounded-2xl bg-white text-slate-900 border border-slate-200 p-6 flex flex-col justify-between">
                <div>
                  <div className="w-11 h-11 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
                    <Scissors className="w-5 h-5" aria-hidden="true" />
                  </div>
                  <h3 className="mt-5 font-display text-xl font-bold text-slate-900">
                    Split PDF
                  </h3>
                  <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                    Inspect total page count, enter custom page ranges like 1-3, 5, or click page
                    thumbnails to extract a clean PDF.
                  </p>
                </div>
                <div className="mt-6 pt-4 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => openToolFromCard('split')}
                    className="inline-flex items-center gap-2 text-sm font-semibold text-blue-600 hover:text-blue-700 cursor-pointer"
                  >
                    <span>Open Split PDF</span>
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>
              </article>

              <article className="rounded-2xl bg-white text-slate-900 border border-slate-200 p-6 flex flex-col justify-between">
                <div>
                  <div className="w-11 h-11 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
                    <RotateCw className="w-5 h-5" aria-hidden="true" />
                  </div>
                  <h3 className="mt-5 font-display text-xl font-bold text-slate-900">
                    Rotate PDF
                  </h3>
                  <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                    Fix sideways scans by rotating all pages or specific pages by 90°, 180°, or 270°
                    with real-time orientation previews.
                  </p>
                </div>
                <div className="mt-6 pt-4 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => openToolFromCard('rotate')}
                    className="inline-flex items-center gap-2 text-sm font-semibold text-blue-600 hover:text-blue-700 cursor-pointer"
                  >
                    <span>Open Rotate PDF</span>
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>
              </article>
            </div>
          </div>

          <div className="pt-8 border-t border-slate-800/80">
            <div className="max-w-2xl">
              <h3 className="font-display text-xl sm:text-2xl font-bold text-white tracking-tight">
                More Document &amp; Image Tools
              </h3>
              <p className="mt-2 text-sm sm:text-base text-slate-300 leading-relaxed">
                Manage pages, convert between PDF and JPG, stamp text watermarks, and insert page
                numbers locally in your browser.
              </p>
            </div>

            <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {ADDITIONAL_TOOLS.map((tool) => {
                const Icon = tool.icon;
                return (
                  <article
                    key={tool.id}
                    className="rounded-2xl bg-white text-slate-900 border border-slate-200 p-6 flex flex-col justify-between"
                  >
                    <div>
                      <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
                        <Icon className="w-5 h-5" aria-hidden="true" />
                      </div>
                      <h4 className="mt-4 font-display text-lg font-bold text-slate-900">
                        {tool.title}
                      </h4>
                      <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                        {tool.description}
                      </p>
                    </div>
                    <div className="mt-5 pt-4 border-t border-slate-100">
                      <button
                        type="button"
                        onClick={() => openToolFromCard(tool.id)}
                        className="inline-flex items-center gap-2 text-sm font-semibold text-blue-600 hover:text-blue-700 cursor-pointer"
                      >
                        <span>{tool.cta}</span>
                        <ArrowRight className="w-4 h-4" aria-hidden="true" />
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>

          <div className="pt-8 border-t border-slate-800/80">
            <div className="max-w-2xl">
              <h3 className="font-display text-xl sm:text-2xl font-bold text-white tracking-tight">
                Advanced PDF &amp; Office Tools
              </h3>
              <p className="mt-2 text-sm sm:text-base text-slate-300 leading-relaxed">
                Compress files, sign documents, extract scanned text with OCR, encrypt PDFs with
                passwords, and convert text-based PDFs to Word.
              </p>
            </div>

            <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {ADVANCED_TOOLS.map((tool) => {
                const Icon = tool.icon;
                return (
                  <article
                    key={tool.id}
                    className={`rounded-2xl p-6 flex flex-col justify-between border ${
                      tool.comingSoon
                        ? 'bg-[#0F1B36] text-white border-slate-800'
                        : 'bg-white text-slate-900 border-slate-200'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-3">
                        <div
                          className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                            tool.comingSoon
                              ? 'bg-slate-800 text-blue-300'
                              : 'bg-blue-50 text-blue-600'
                          }`}
                        >
                          <Icon className="w-5 h-5" aria-hidden="true" />
                        </div>
                        {tool.comingSoon && (
                          <span className="text-xs font-medium text-blue-300">
                            Coming Soon
                          </span>
                        )}
                      </div>
                      <h4
                        className={`mt-4 font-display text-lg font-bold ${
                          tool.comingSoon ? 'text-white' : 'text-slate-900'
                        }`}
                      >
                        {tool.title}
                      </h4>
                      <p
                        className={`mt-2 text-sm leading-relaxed ${
                          tool.comingSoon ? 'text-slate-300' : 'text-slate-600'
                        }`}
                      >
                        {tool.description}
                      </p>
                    </div>
                    <div
                      className={`mt-5 pt-4 border-t ${
                        tool.comingSoon ? 'border-slate-800' : 'border-slate-100'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => openToolFromCard(tool.id)}
                        className={`inline-flex items-center gap-2 text-sm font-semibold cursor-pointer ${
                          tool.comingSoon
                            ? 'text-blue-300 hover:text-blue-200'
                            : 'text-blue-600 hover:text-blue-700'
                        }`}
                      >
                        <span>{tool.cta}</span>
                        <ArrowRight className="w-4 h-4" aria-hidden="true" />
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* Upcoming Smart Modules: AI Document Assistant, WorkMate, Document Creator */}
      <section className="py-16 sm:py-20 bg-[#081022] border-t border-slate-800/80">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-10">
          <div className="max-w-2xl">
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-white tracking-tight">
              Expanding the Smart Workspace
            </h2>
            <p className="mt-3 text-base text-slate-300 leading-relaxed">
              The next phase of PDFWork AI will introduce intelligent drafting, collaboration, and
              document automation modules.
            </p>
          </div>

          <div className="grid gap-6 lg:grid-cols-3">
            {/* Section 6: AI Document Assistant */}
            <section
              aria-labelledby="heading-ai-assistant"
              className="rounded-2xl border border-slate-800 bg-[#0F1B36] p-6 sm:p-7 flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between gap-4">
                  <Sparkles className="w-5 h-5 text-blue-400" aria-hidden="true" />
                  <span className="text-xs font-medium text-blue-300">
                    Coming Soon
                  </span>
                </div>
                <h3
                  id="heading-ai-assistant"
                  className="mt-5 font-display text-xl font-bold text-white"
                >
                  AI Document Assistant
                </h3>
                <p className="mt-3 text-sm text-slate-300 leading-relaxed">
                  Summarize lengthy contracts, extract structured key clauses, and ask grounded
                  questions across multi-page PDFs with source page citations.
                </p>
              </div>
              <p className="mt-6 pt-4 border-t border-slate-800 text-xs text-slate-400">
                Planned module · In active development
              </p>
            </section>

            {/* Section 7: WorkMate */}
            <section
              aria-labelledby="heading-workmate"
              className="rounded-2xl border border-slate-800 bg-[#0F1B36] p-6 sm:p-7 flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between gap-4">
                  <Users className="w-5 h-5 text-blue-400" aria-hidden="true" />
                  <span className="text-xs font-medium text-blue-300">
                    Coming Soon
                  </span>
                </div>
                <h3
                  id="heading-workmate"
                  className="mt-5 font-display text-xl font-bold text-white"
                >
                  WorkMate
                </h3>
                <p className="mt-3 text-sm text-slate-300 leading-relaxed">
                  Save repeatable PDF preparation workflows—batch renaming, page extraction rules,
                  and team packet assembly—into reusable templates.
                </p>
              </div>
              <p className="mt-6 pt-4 border-t border-slate-800 text-xs text-slate-400">
                Planned module · In active development
              </p>
            </section>

            {/* Section 8: Document Creator */}
            <section
              aria-labelledby="heading-document-creator"
              className="rounded-2xl border border-slate-800 bg-[#0F1B36] p-6 sm:p-7 flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between gap-4">
                  <FileText className="w-5 h-5 text-blue-400" aria-hidden="true" />
                  <span className="text-xs font-medium text-blue-300">
                    Coming Soon
                  </span>
                </div>
                <h3
                  id="heading-document-creator"
                  className="mt-5 font-display text-xl font-bold text-white"
                >
                  Document Creator
                </h3>
                <p className="mt-3 text-sm text-slate-300 leading-relaxed">
                  Compose clean proposals, invoices, and structured reports from scratch and export
                  print-ready PDF documents directly from your workspace.
                </p>
              </div>
              <p className="mt-6 pt-4 border-t border-slate-800 text-xs text-slate-400">
                Planned module · In active development
              </p>
            </section>
          </div>
        </div>
      </section>

      {/* FAQ Section on White Surface */}
      <section className="py-16 sm:py-20 bg-white text-slate-900 border-t border-slate-200">
        <div className="max-w-4xl mx-auto px-4 sm:px-6">
          <div className="max-w-2xl">
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
              Frequently Asked Questions
            </h2>
            <p className="mt-3 text-base text-slate-600 leading-relaxed">
              Clear answers about local browser processing, file privacy, and supported PDF tools.
            </p>
          </div>

          <div className="mt-8 divide-y divide-slate-200 border-y border-slate-200">
            {FAQ_ITEMS.map((item, idx) => {
              const isOpen = openFaqIndex === idx;
              return (
                <div key={item.q} className="py-4">
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpenFaqIndex(isOpen ? null : idx)}
                    className="w-full flex items-center justify-between gap-4 py-2 text-left cursor-pointer group"
                  >
                    <span className="font-display text-base sm:text-lg font-semibold text-slate-900 group-hover:text-blue-600 transition-colors">
                      {item.q}
                    </span>
                    <ChevronDown
                      className={`w-5 h-5 text-slate-500 shrink-0 transition-transform duration-150 ${
                        isOpen ? 'rotate-180 text-blue-600' : ''
                      }`}
                      aria-hidden="true"
                    />
                  </button>
                  {isOpen && (
                    <p className="mt-2 pb-2 text-sm sm:text-base text-slate-600 leading-relaxed max-w-3xl">
                      {item.a}
                    </p>
                  )}
                </div>
              );
            })}
          </div>

          <div className="mt-10 flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-slate-50 p-6">
            <div>
              <h3 className="font-display text-lg font-bold text-slate-900">
                Ready to prepare your documents?
              </h3>
              <p className="mt-1 text-sm text-slate-600">
                Jump back to the workspace to merge, split, organize, convert, or watermark PDFs
                locally.
              </p>
            </div>
            <button
              type="button"
              onClick={() => openToolFromCard('merge')}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white hover:bg-blue-700 transition-colors whitespace-nowrap shrink-0 min-h-[44px] cursor-pointer"
            >
              <FilePlus2 className="w-4 h-4" aria-hidden="true" />
              <span>Start Working with PDFs</span>
            </button>
          </div>
        </div>
      </section>
    </main>
  );
}
