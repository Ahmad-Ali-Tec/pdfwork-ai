import { ArrowLeft, ShieldCheck } from 'lucide-react';
import type { PageRoute } from '../types/pdf';

interface PrivacyPageProps {
  onNavigatePage: (page: PageRoute) => void;
}

export function PrivacyPage({ onNavigatePage }: PrivacyPageProps) {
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

        <article className="rounded-2xl bg-white text-slate-900 p-6 sm:p-10 shadow-sm border border-slate-200 space-y-6">
          <div className="border-b border-slate-200 pb-6">
            <div className="flex items-center gap-2 text-sm font-medium text-blue-600">
              <ShieldCheck className="w-4 h-4" aria-hidden="true" />
              <span>Privacy Policy</span>
            </div>
            <h1 className="mt-2 font-display text-3xl sm:text-4xl font-bold tracking-tight text-slate-900">
              Your Files Stay on Your Device
            </h1>
            <p className="mt-2 text-xs text-slate-500">
              Last updated: December 2026
            </p>
          </div>

          <section className="space-y-3">
            <h2 className="font-display text-lg font-semibold text-slate-900">
              1. Zero Server Uploads
            </h2>
            <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
              PDFWork AI performs all Merge, Split, and Rotate operations locally inside your web
              browser using client-side JavaScript. Your PDF documents are never uploaded,
              transmitted, or stored on our servers.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="font-display text-lg font-semibold text-slate-900">
              2. No Accounts or Personal Data Collection
            </h2>
            <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
              You do not need to create an account, sign in, or provide an email address to use
              PDFWork AI. We do not sell, rent, or share personal information or document contents
              with third parties.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="font-display text-lg font-semibold text-slate-900">
              3. Temporary Browser Memory
            </h2>
            <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
              When you select a PDF file, it is read into temporary browser memory solely to render
              page previews and generate your requested output file. Closing or refreshing the tab
              or clicking Reset immediately clears those document bytes from memory.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="font-display text-lg font-semibold text-slate-900">
              4. Future Modules
            </h2>
            <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
              Upcoming features marked Coming Soon (AI Document Assistant, WorkMate, and Document
              Creator) are not yet active. Before any future feature introduces optional cloud
              processing, this Privacy Policy will be updated with clear opt-in disclosures.
            </p>
          </section>
        </article>
      </div>
    </main>
  );
}
