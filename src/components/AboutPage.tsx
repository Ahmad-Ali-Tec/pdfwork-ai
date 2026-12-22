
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
          className="inline-flex items-center gap-2 text-sm font-medium text-blue-700 hover:text-blue-900 transition-colors cursor-pointer"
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
              PDFWork AI is an online platform designed to make working
              with PDF documents easier, faster, and more accessible.
              Our goal is to bring essential PDF tools together in one
              simple workspace, helping students, professionals,
              businesses, and everyday users manage their documents
              without complicated software.
            </p>
          </div>

          <div className="grid gap-6 sm:grid-cols-3">
            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-5">
              <Lock className="w-5 h-5 text-blue-600 mb-3" aria-hidden="true" />

              <h2 className="font-display font-semibold text-slate-900">
                Privacy Awareness
              </h2>

              <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                We aim to handle documents responsibly. File processing
                methods may vary depending on the PDF tool you choose.
                Please review our Privacy Policy before using the service
                with sensitive documents.
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-5">
              <Cpu className="w-5 h-5 text-blue-600 mb-3" aria-hidden="true" />

              <h2 className="font-display font-semibold text-slate-900">
                Useful PDF Tools
              </h2>

              <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                Our workspace brings together document organization,
                conversion, compression, page management, and other
                useful PDF utilities.
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-5">
              <Zap className="w-5 h-5 text-blue-600 mb-3" aria-hidden="true" />

              <h2 className="font-display font-semibold text-slate-900">
                Simple Experience
              </h2>

              <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                We focus on clear controls, straightforward workflows,
                and an easy-to-use interface so users can complete
                everyday document tasks with confidence.
              </p>
            </div>
          </div>

          <div className="space-y-4">
            <h2 className="font-display text-xl font-bold text-slate-900">
              Our PDF Tools
            </h2>

            <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
              PDFWork AI provides a collection of online tools for
              working with PDF documents, including merging, splitting,
              rotating, compressing, organizing, converting, protecting,
              signing, and extracting document content.
            </p>

            <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
              We aim to make these tools accessible through one
              convenient workspace without requiring users to install
              desktop PDF software.
            </p>
          </div>

          <div className="space-y-4">
            <h2 className="font-display text-xl font-bold text-slate-900">
              Free Access and Account Features
            </h2>

            <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
              PDFWork AI provides free access to its available PDF
              tools without requiring an account. Creating an account
              or signing in is optional and is provided only for
              account-related convenience. PDF processing does not
              require credits, subscriptions, or payments.
            </p>
          </div>

          <div className="space-y-4">
            <h2 className="font-display text-xl font-bold text-slate-900">
              What's Coming Next
            </h2>

            <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
              We are working toward expanding the platform with
              additional productivity features, including AI Document
              Assistant, WorkMate, and Document Creator. These features
              will be introduced as they become available.
            </p>
          </div>

          <div className="border-t border-slate-200 pt-6 space-y-3">
            <h2 className="font-display text-xl font-bold text-slate-900">
              Get in Touch
            </h2>

            <p className="text-sm text-slate-600 leading-relaxed">
              Have a question, suggestion, or feedback? We would be
              happy to hear from you.
            </p>

            <a
              href="mailto:aa.digital9898@gmail.com"
              className="text-sm font-semibold text-blue-700 hover:text-blue-900 break-all"
            >
              aa.digital9898@gmail.com
            </a>
          </div>
        </section>
      </div>
    </main>
  );
}
