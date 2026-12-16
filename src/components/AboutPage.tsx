import { ArrowLeft, Cpu, Lock, Zap } from 'lucide-react';
import type { PageRoute } from '../types/pdf';

interface AboutPageProps {
  onNavigatePage: (page: PageRoute) => void;
}

export function AboutPage({ onNavigatePage }: AboutPageProps) {
  return (
    <main className="py-12 sm:py-16">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 space-y-8">
        <button
          type="button"
          onClick={() => onNavigatePage('home')}
          className="inline-flex items-center gap-2 text-sm font-medium text-blue-300 hover:text-white transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>Back to Workspace</span>
        </button>

        <section className="rounded-2xl bg-white text-slate-900 p-6 sm:p-10 shadow-sm border border-slate-200 space-y-8">
          <div className="border-b border-slate-200 pb-6">
            <p className="text-sm font-medium text-blue-600">
              Smart Documents. Smarter Work.
            </p>
            <h1 className="mt-2 font-display text-3xl sm:text-4xl font-bold tracking-tight text-slate-900">
              About PDFWork AI
            </h1>
            <p className="mt-4 text-base sm:text-lg text-slate-600 leading-relaxed">
              PDFWork AI is built around a straightforward principle: everyday document tools
              should be fast, dependable, and private by default. Instead of uploading sensitive
              contracts, invoices, or reports to remote servers, every PDF operation runs directly
              inside your browser.
            </p>
          </div>

          <div className="grid gap-6 sm:grid-cols-3">
            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-5">
              <Lock className="w-5 h-5 text-blue-600 mb-3" aria-hidden="true" />
              <h2 className="font-display font-semibold text-slate-900">
                Local-First Security
              </h2>
              <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                Documents stay in your browser memory from start to finish. No accounts, no cloud
                queues, and no remote file storage.
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-5">
              <Cpu className="w-5 h-5 text-blue-600 mb-3" aria-hidden="true" />
              <h2 className="font-display font-semibold text-slate-900">
                Modern PDF Engine
              </h2>
              <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                Powered by PDF-lib for structural PDF manipulation and PDF.js for accurate client-side
                page thumbnail rendering.
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-5">
              <Zap className="w-5 h-5 text-blue-600 mb-3" aria-hidden="true" />
              <h2 className="font-display font-semibold text-slate-900">
                Focused Workflow
              </h2>
              <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                Merge, split, and rotate PDFs in seconds with clear controls, validation checks, and
                instant downloads.
              </p>
            </div>
          </div>

          <div className="space-y-4">
            <h2 className="font-display text-xl font-bold text-slate-900">
              What Is Available Today &amp; What Is Next
            </h2>
            <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
              This initial release provides three production-ready local PDF utilities: Merge PDF
              with drag-and-drop ordering, Split PDF with visual page selection and range parsing,
              and Rotate PDF with live orientation previews for all or selected pages.
            </p>
            <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
              Upcoming releases will expand the workspace with the AI Document Assistant, WorkMate
              workflow helper, and Document Creator modules once they meet the same standards for
              reliability and user privacy.
            </p>
          </div>
        </section>
      </div>
    </main>
  );
}
