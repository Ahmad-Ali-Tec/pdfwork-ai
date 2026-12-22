import { useState, Suspense, lazy } from 'react';
import {
  ArrowRight, Check, ChevronDown, FileImage, FileOutput, FileSearch, FileText,
  FileType, Files, Hash, Layers, LockKeyhole, Minimize2, PenLine, RotateCw,
  Scissors, ShieldCheck, Stamp, Trash2, X,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import type { PdfFileItem, ToolId } from '../types/pdf';
import { formatFileSize, validateAndLoadPdf } from '../utils/pdfEngine';
import { DropZone } from './DropZone';
import { ToolContent, ToolHero } from '../seo/SeoContent';
import { toolRoute } from '../seo/routes';

const MergeTool = lazy(() => import('./MergeTool').then((m) => ({ default: m.MergeTool })));
const SplitTool = lazy(() => import('./SplitTool').then((m) => ({ default: m.SplitTool })));
const RotateTool = lazy(() => import('./RotateTool').then((m) => ({ default: m.RotateTool })));
const DeletePagesTool = lazy(() => import('./DeletePagesTool').then((m) => ({ default: m.DeletePagesTool })));
const ExtractPagesTool = lazy(() => import('./ExtractPagesTool').then((m) => ({ default: m.ExtractPagesTool })));
const OrganizePdfTool = lazy(() => import('./OrganizePdfTool').then((m) => ({ default: m.OrganizePdfTool })));
const PdfToJpgTool = lazy(() => import('./PdfToJpgTool').then((m) => ({ default: m.PdfToJpgTool })));
const JpgToPdfTool = lazy(() => import('./JpgToPdfTool').then((m) => ({ default: m.JpgToPdfTool })));
const WatermarkTool = lazy(() => import('./WatermarkTool').then((m) => ({ default: m.WatermarkTool })));
const PageNumbersTool = lazy(() => import('./PageNumbersTool').then((m) => ({ default: m.PageNumbersTool })));
const CompressPdfTool = lazy(() => import('./CompressPdfTool').then((m) => ({ default: m.CompressPdfTool })));
const SignPdfTool = lazy(() => import('./SignPdfTool').then((m) => ({ default: m.SignPdfTool })));
const OcrPdfTool = lazy(() => import('./OcrPdfTool').then((m) => ({ default: m.OcrPdfTool })));
const ProtectPdfTool = lazy(() => import('./ProtectPdfTool').then((m) => ({ default: m.ProtectPdfTool })));
const PdfToWordTool = lazy(() => import('./PdfToWordTool').then((m) => ({ default: m.PdfToWordTool })));
const WordToPdfTool = lazy(() => import('./WordToPdfTool').then((m) => ({ default: m.WordToPdfTool })));

interface HomepageProps {
  activeTool: ToolId | null;
  onSelectTool: (tool: ToolId | null) => void;
}

type ToolCard = { id: ToolId; name: string; description: string; icon: LucideIcon; soon?: boolean };
type ToolGroup = { name: string; description: string; accent: 'blue' | 'violet' | 'amber' | 'green'; tools: ToolCard[] };

const GROUPS: ToolGroup[] = [
  {
    name: 'Organize', description: 'Arrange, separate and manage PDF pages.', accent: 'blue',
    tools: [
      { id: 'merge', name: 'Merge PDF', description: 'Combine multiple PDFs into one file.', icon: Layers },
      { id: 'split', name: 'Split PDF', description: 'Separate a document into smaller files.', icon: Scissors },
      { id: 'rotate', name: 'Rotate PDF', description: 'Correct page orientation in seconds.', icon: RotateCw },
      { id: 'delete-pages', name: 'Delete Pages', description: 'Remove pages you no longer need.', icon: Trash2 },
      { id: 'extract-pages', name: 'Extract Pages', description: 'Save selected pages as a new PDF.', icon: FileOutput },
      { id: 'organize-pages', name: 'Organize PDF', description: 'Reorder pages with visual previews.', icon: Files },
    ],
  },
  {
    name: 'Convert', description: 'Move between PDF and familiar file formats.', accent: 'violet',
    tools: [
      { id: 'pdf-to-jpg', name: 'PDF to JPG', description: 'Turn PDF pages into clear images.', icon: FileImage },
      { id: 'jpg-to-pdf', name: 'JPG to PDF', description: 'Combine images into one PDF.', icon: FileOutput },
      { id: 'pdf-to-word', name: 'PDF to Word', description: 'Make selectable PDF text editable.', icon: FileText },
      { id: 'word-to-pdf', name: 'Word to PDF', description: 'Convert Word documents to PDF.', icon: FileType, soon: true },
    ],
  },
  {
    name: 'Edit', description: 'Add useful details and signatures to documents.', accent: 'amber',
    tools: [
      { id: 'watermark', name: 'Watermark PDF', description: 'Add a custom text watermark.', icon: Stamp },
      { id: 'page-numbers', name: 'Page Numbers', description: 'Number pages with flexible placement.', icon: Hash },
      { id: 'sign', name: 'Sign PDF', description: 'Place a drawn or uploaded signature.', icon: PenLine },
    ],
  },
  {
    name: 'Optimize & Secure', description: 'Reduce file size and protect document content.', accent: 'green',
    tools: [
      { id: 'compress', name: 'Compress PDF', description: 'Reduce PDF size for easier sharing.', icon: Minimize2 },
      { id: 'ocr', name: 'OCR PDF', description: 'Recognize text in scanned documents.', icon: FileSearch },
      { id: 'protect', name: 'Protect PDF', description: 'Add a password to your PDF.', icon: LockKeyhole },
    ],
  },
];

const FAQ_ITEMS = [
  { q: 'Is PDFWork AI free to use?', a: 'Yes. The available PDF tools are free to use. There are no credits, per-tool deductions, subscriptions or payment requirements.' },
  { q: 'Do I need to create an account?', a: 'No. You can use the available PDF tools without registering or logging in. An account is optional.' },
  { q: 'Are my documents uploaded to a server?', a: 'The available PDF tools process documents locally inside your browser. Your files stay on your device during processing.' },
  { q: 'Which PDF tools are available?', a: 'You can organize, convert, edit, compress, secure and extract text from PDF documents. Word to PDF is currently marked Coming Soon.' },
  { q: 'Can I use PDFWork AI on my phone?', a: 'Yes. The interface is designed to work on mobile, tablet and desktop screens.' },
  { q: 'Does Sign PDF create a certificate-backed digital signature?', a: 'No. Sign PDF places a visual signature image on the page. It does not apply a cryptographic certificate-backed digital signature.' },
  { q: 'Which languages does OCR support?', a: 'OCR PDF supports English, Urdu and Arabic. Output options differ by language.' },
];

const accentClasses = {
  blue: { icon: 'bg-blue-50 text-blue-700', border: 'hover:border-blue-300', dot: 'bg-blue-600', label: 'text-blue-700' },
  violet: { icon: 'bg-violet-50 text-violet-700', border: 'hover:border-violet-300', dot: 'bg-violet-600', label: 'text-violet-700' },
  amber: { icon: 'bg-amber-50 text-amber-700', border: 'hover:border-amber-300', dot: 'bg-amber-500', label: 'text-amber-700' },
  green: { icon: 'bg-emerald-50 text-emerald-700', border: 'hover:border-emerald-300', dot: 'bg-emerald-600', label: 'text-emerald-700' },
};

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
      try { loaded.push(await validateAndLoadPdf(file)); }
      catch (err) { errors.push(err instanceof Error ? err.message : `Failed to read ${file.name}.`); }
    }
    setQuickLoading(false);
    if (errors.length) setQuickError(errors.join(' '));
    if (loaded.length >= 2) { setSharedFiles(loaded); onSelectTool('merge'); }
    else if (loaded.length === 1) { setSharedFiles(loaded); onSelectTool('split'); }
  };

  const handleResetWorkspace = () => { setSharedFiles([]); setQuickError(null); };
  const openTool = (tool: ToolId) => {
    onSelectTool(tool);
    window.setTimeout(() => document.getElementById('pdf-workspace')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 60);
  };
  const singleFile = sharedFiles[0] ?? null;

  return (
    <main className="bg-[#f6f8fc] text-slate-900">
      {activeTool ? (
        <section className="mx-auto max-w-6xl px-4 pb-12 pt-8 sm:px-6 sm:pt-12">
          <ToolHero route={toolRoute(activeTool)} />
          <div id="pdf-workspace" className="mt-8 scroll-mt-24 overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-[0_18px_60px_-35px_rgba(8,16,34,0.28)]">
            {singleFile && activeTool !== 'jpg-to-pdf' && activeTool !== 'word-to-pdf' && (
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 bg-slate-50 px-5 py-3 text-sm text-slate-600">
                <span className="font-medium text-slate-800">Current document</span>
                <span className="max-w-full truncate">{singleFile.name} · {formatFileSize(singleFile.size)}</span>
              </div>
            )}
            <div className="p-4 sm:p-8">
              <Suspense fallback={<div className="p-8 text-center text-sm text-slate-500">Loading tool…</div>}>
                {activeTool === 'merge' && <MergeTool initialFiles={sharedFiles} onResetAll={handleResetWorkspace} />}
                {activeTool === 'split' && <SplitTool initialFile={singleFile} onFileLoaded={(item) => setSharedFiles([item])} onResetAll={handleResetWorkspace} />}
                {activeTool === 'rotate' && <RotateTool initialFile={singleFile} onFileLoaded={(item) => setSharedFiles([item])} onResetAll={handleResetWorkspace} />}
                {activeTool === 'delete-pages' && <DeletePagesTool initialFile={singleFile} onFileLoaded={(item) => setSharedFiles([item])} onResetAll={handleResetWorkspace} />}
                {activeTool === 'extract-pages' && <ExtractPagesTool initialFile={singleFile} onFileLoaded={(item) => setSharedFiles([item])} onResetAll={handleResetWorkspace} />}
                {activeTool === 'organize-pages' && <OrganizePdfTool initialFile={singleFile} onFileLoaded={(item) => setSharedFiles([item])} onResetAll={handleResetWorkspace} />}
                {activeTool === 'pdf-to-jpg' && <PdfToJpgTool initialFile={singleFile} onFileLoaded={(item) => setSharedFiles([item])} onResetAll={handleResetWorkspace} />}
                {activeTool === 'jpg-to-pdf' && <JpgToPdfTool onResetAll={handleResetWorkspace} />}
                {activeTool === 'watermark' && <WatermarkTool initialFile={singleFile} onFileLoaded={(item) => setSharedFiles([item])} onResetAll={handleResetWorkspace} />}
                {activeTool === 'page-numbers' && <PageNumbersTool initialFile={singleFile} onFileLoaded={(item) => setSharedFiles([item])} onResetAll={handleResetWorkspace} />}
                {activeTool === 'compress' && <CompressPdfTool initialFile={singleFile} onFileLoaded={(item) => setSharedFiles([item])} onResetAll={handleResetWorkspace} />}
                {activeTool === 'sign' && <SignPdfTool initialFile={singleFile} onFileLoaded={(item) => setSharedFiles([item])} onResetAll={handleResetWorkspace} />}
                {activeTool === 'ocr' && <OcrPdfTool initialFile={singleFile} onFileLoaded={(item) => setSharedFiles([item])} onResetAll={handleResetWorkspace} />}
                {activeTool === 'protect' && <ProtectPdfTool initialFile={singleFile} onFileLoaded={(item) => setSharedFiles([item])} onResetAll={handleResetWorkspace} />}
                {activeTool === 'pdf-to-word' && <PdfToWordTool initialFile={singleFile} onFileLoaded={(item) => setSharedFiles([item])} onResetAll={handleResetWorkspace} />}
                {activeTool === 'word-to-pdf' && <WordToPdfTool onSelectTool={onSelectTool} />}
              </Suspense>
            </div>
          </div>
          <div className="mt-8"><ToolContent route={toolRoute(activeTool)} /></div>
        </section>
      ) : (
        <>
          <section className="relative overflow-hidden bg-[#081022] px-4 pb-16 pt-14 text-white sm:px-6 sm:pb-20 sm:pt-20">
            <div className="pointer-events-none absolute inset-0 opacity-40" aria-hidden="true">
              <div className="absolute -right-28 -top-36 h-96 w-96 rounded-full bg-blue-600/20 blur-3xl" />
              <div className="absolute -bottom-48 left-1/4 h-96 w-96 rounded-full bg-indigo-500/10 blur-3xl" />
            </div>
            <div className="relative mx-auto max-w-5xl">
              <div className="mx-auto max-w-3xl text-center">
                <div className="inline-flex items-center gap-2 rounded-full border border-blue-400/25 bg-blue-400/10 px-3 py-1.5 text-xs font-semibold tracking-wide text-blue-200">
                  <span className="h-1.5 w-1.5 rounded-full bg-blue-400" /> SIMPLE PDF TOOLS. NO FRICTION.
                </div>
                <h1 className="mt-6 font-display text-4xl font-bold leading-[1.08] tracking-tight sm:text-5xl lg:text-6xl">
                  Your PDFs, <span className="text-blue-400">in order.</span>
                </h1>
                <p className="mx-auto mt-5 max-w-2xl text-base leading-7 text-slate-300 sm:text-lg">
                  The essential tools to organize, convert and refine documents. Choose a tool or add a file to get started.
                </p>
              </div>

              <div className="mx-auto mt-10 max-w-3xl rounded-[28px] border border-white/10 bg-white p-3 shadow-[0_30px_90px_-35px_rgba(37,99,235,0.5)] sm:mt-12 sm:p-5">
                {quickError && (
                  <div role="alert" className="mb-3 flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-800">
                    <X className="mt-0.5 h-4 w-4 shrink-0" />
                    <span className="flex-1">{quickError}</span>
                    <button type="button" onClick={() => setQuickError(null)} className="min-h-11 px-2 font-semibold underline">Dismiss</button>
                  </div>
                )}
                <DropZone multiple isLoading={quickLoading} title="Drop your files here" subtitle="Add one PDF to start working, or several PDFs to combine them." buttonLabel="Choose PDF files" onFilesSelected={handleQuickUpload} />
                <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2 px-2 pb-2 pt-4 text-xs font-medium text-slate-500">
                  <span className="inline-flex items-center gap-1.5"><ShieldCheck className="h-4 w-4 text-emerald-600" /> Processed in your browser</span>
                  <span className="inline-flex items-center gap-1.5"><Check className="h-4 w-4 text-emerald-600" /> Free to use</span>
                  <span className="inline-flex items-center gap-1.5"><Check className="h-4 w-4 text-emerald-600" /> No account required</span>
                </div>
              </div>
            </div>
          </section>

          <section id="popular-tools" className="mx-auto max-w-6xl scroll-mt-24 px-4 py-16 sm:px-6 sm:py-20">
            <div className="mb-10 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.16em] text-blue-700">The toolkit</p>
                <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-[#081022] sm:text-4xl">Find the right tool</h2>
                <p className="mt-3 max-w-2xl text-base leading-7 text-slate-600">Sixteen focused tools, grouped around the work you need to get done.</p>
              </div>
              <span className="text-sm font-medium text-slate-500">15 available · 1 coming soon</span>
            </div>

            <div className="space-y-12">
              {GROUPS.map((group) => {
                const colors = accentClasses[group.accent];
                return (
                  <section key={group.name} aria-labelledby={`group-${group.accent}`}>
                    <div className="mb-5 flex items-center gap-3">
                      <span className={`h-2.5 w-2.5 rounded-full ${colors.dot}`} />
                      <div>
                        <h3 id={`group-${group.accent}`} className="font-display text-xl font-bold text-[#081022]">{group.name}</h3>
                        <p className="mt-0.5 text-sm text-slate-500">{group.description}</p>
                      </div>
                    </div>
                    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                      {group.tools.map((tool) => {
                        const Icon = tool.icon;
                        return (
                          <button key={tool.id} type="button" onClick={() => openTool(tool.id)} disabled={tool.soon}
                            className={`group relative flex min-h-[132px] items-start gap-4 rounded-2xl border border-slate-200 bg-white p-5 text-left shadow-[0_2px_10px_rgba(15,23,42,0.025)] transition-all hover:-translate-y-0.5 hover:shadow-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 ${colors.border} ${tool.soon ? 'cursor-not-allowed opacity-80' : 'cursor-pointer'}`}>
                            <span className={`paper-icon relative flex h-12 w-12 shrink-0 items-center justify-center rounded-xl ${colors.icon}`}>
                              <Icon className="h-5 w-5" strokeWidth={1.9} />
                            </span>
                            <span className="min-w-0 flex-1">
                              <span className="flex flex-wrap items-center gap-2 font-display text-[15px] font-bold text-slate-900">{tool.name}
                                {tool.soon && <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-slate-500">Coming Soon</span>}
                              </span>
                              <span className="mt-1.5 block text-sm leading-5 text-slate-500">{tool.description}</span>
                              {!tool.soon && <span className={`mt-3 inline-flex items-center gap-1 text-xs font-bold ${colors.label}`}>Open tool <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" /></span>}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </section>
                );
              })}
            </div>
          </section>

          <section className="border-y border-slate-200 bg-white px-4 py-16 sm:px-6 sm:py-20">
            <div className="mx-auto grid max-w-6xl gap-10 md:grid-cols-[0.9fr_1.1fr] md:items-center">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.16em] text-emerald-700">Privacy comes first</p>
                <h2 className="mt-3 font-display text-3xl font-bold leading-tight tracking-tight text-[#081022]">Your documents stay on your device.</h2>
                <p className="mt-4 max-w-lg text-base leading-7 text-slate-600">Available PDF tools process your files directly in your browser. No document upload to a processing server is needed.</p>
              </div>
              <div className="rounded-3xl border border-emerald-100 bg-emerald-50/70 p-7 sm:p-9">
                <div className="flex items-center gap-4">
                  <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white text-emerald-700 shadow-sm"><ShieldCheck className="h-7 w-7" /></div>
                  <div><p className="font-display text-lg font-bold text-slate-900">Private by design</p><p className="mt-1 text-sm text-slate-600">Your browser handles the work locally.</p></div>
                </div>
                <div className="mt-7 grid gap-3 sm:grid-cols-2">
                  {['No server processing', 'No credit deductions', 'No account required', 'Download your result'].map((item) => <div key={item} className="flex items-center gap-2 text-sm font-medium text-slate-700"><Check className="h-4 w-4 text-emerald-700" />{item}</div>)}
                </div>
              </div>
            </div>
          </section>

          <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
            <div className="text-center">
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-blue-700">A simple workflow</p>
              <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-[#081022] sm:text-4xl">Done in three steps</h2>
            </div>
            <div className="mt-10 grid gap-5 md:grid-cols-3">
              {[
                { n: '01', title: 'Choose a tool', body: 'Find the task you need from the organized tool groups.' },
                { n: '02', title: 'Add your file', body: 'Select a document or drag it into the upload area.' },
                { n: '03', title: 'Download the result', body: 'Apply your settings and save the finished file.' },
              ].map((step) => <article key={step.n} className="rounded-2xl border border-slate-200 bg-white p-6"><span className="font-display text-sm font-extrabold tracking-widest text-blue-700">{step.n}</span><h3 className="mt-4 font-display text-lg font-bold text-slate-900">{step.title}</h3><p className="mt-2 text-sm leading-6 text-slate-600">{step.body}</p></article>)}
            </div>
          </section>

          <section className="border-t border-slate-200 bg-white px-4 py-16 sm:px-6 sm:py-20">
            <div className="mx-auto max-w-4xl">
              <div className="max-w-2xl"><p className="text-xs font-bold uppercase tracking-[0.16em] text-blue-700">Need to know</p><h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-[#081022]">Frequently asked questions</h2><p className="mt-3 text-base text-slate-600">Straightforward answers about tools, privacy and getting started.</p></div>
              <div className="mt-8 divide-y divide-slate-200 border-y border-slate-200">
                {FAQ_ITEMS.map((item, index) => {
                  const isOpen = openFaqIndex === index;
                  return <div key={item.q} className="py-2"><button type="button" aria-expanded={isOpen} onClick={() => setOpenFaqIndex(isOpen ? null : index)} className="flex min-h-12 w-full items-center justify-between gap-4 py-3 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"><span className="font-display text-base font-semibold text-slate-900 sm:text-lg">{item.q}</span><ChevronDown className={`h-5 w-5 shrink-0 text-slate-500 transition-transform ${isOpen ? 'rotate-180' : ''}`} /></button>{isOpen && <p className="max-w-3xl pb-4 pr-8 text-sm leading-6 text-slate-600">{item.a}</p>}</div>;
                })}
              </div>
              <div className="mt-10 flex flex-col gap-4 rounded-2xl bg-[#081022] p-6 text-white sm:flex-row sm:items-center sm:justify-between sm:p-8">
                <div><h3 className="font-display text-xl font-bold">Ready to get started?</h3><p className="mt-1 text-sm text-slate-300">Choose a tool and finish your PDF task in a few steps.</p></div>
                <button type="button" onClick={() => document.getElementById('popular-tools')?.scrollIntoView({ behavior: 'smooth' })} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-bold text-white transition-colors hover:bg-blue-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white">Browse tools <ArrowRight className="h-4 w-4" /></button>
              </div>
            </div>
          </section>
        </>
      )}
    </main>
  );
}
