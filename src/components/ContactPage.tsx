
import { ArrowLeft, Mail, MessageCircle, LifeBuoy } from 'lucide-react';
import type { PageRoute } from '../types/pdf';

interface ContactPageProps {
  onNavigatePage: (page: PageRoute) => void;
}

export function ContactPage({ onNavigatePage }: ContactPageProps) {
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
              We're Here to Help
            </p>
            <h1 className="mt-2 font-display text-3xl sm:text-4xl font-bold tracking-tight text-slate-900">
              Contact Us
            </h1>
            <p className="mt-4 text-base sm:text-lg text-slate-600 leading-relaxed">
              Have a question, feedback, or need help using PDFWork AI?
              We'd be happy to hear from you. Contact our support team by email
              and we'll do our best to assist you.
            </p>
          </div>

          <div className="grid gap-6 sm:grid-cols-2">
            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-6">
              <Mail className="w-6 h-6 text-blue-600 mb-4" aria-hidden="true" />
              <h2 className="font-display font-semibold text-slate-900">
                Email Support
              </h2>
              <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                For questions, technical issues, or general assistance,
                send us an email.
              </p>
              <a
                href="mailto:aa.digital9898@gmail.com"
                className="inline-flex items-center gap-2 mt-4 text-sm font-semibold text-blue-700 hover:text-blue-900 break-all"
              >
                aa.digital9898@gmail.com
              </a>
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-6">
              <MessageCircle className="w-6 h-6 text-blue-600 mb-4" aria-hidden="true" />
              <h2 className="font-display font-semibold text-slate-900">
                Feedback & Suggestions
              </h2>
              <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                Your feedback helps us improve PDFWork AI. Share ideas,
                report problems, or suggest features you'd like to see.
              </p>
            </div>
          </div>

          <div className="rounded-xl border border-blue-100 bg-blue-50/70 p-6">
            <div className="flex items-start gap-3">
              <LifeBuoy className="w-6 h-6 text-blue-600 shrink-0" aria-hidden="true" />
              <div>
                <h2 className="font-display font-semibold text-slate-900">
                  When Contacting Support
                </h2>
                <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                  Please describe the issue you encountered and mention which
                  PDF tool you were using. For your security, do not email
                  confidential documents, passwords, or sensitive personal
                  information.
                </p>
              </div>
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}
