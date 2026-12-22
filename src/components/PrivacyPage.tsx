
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
          className="inline-flex items-center gap-2 text-sm font-medium text-blue-700 hover:text-blue-900 transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>Back to Workspace</span>
        </button>

        <article className="rounded-2xl bg-white text-slate-900 p-6 sm:p-10 shadow-sm border border-slate-200 space-y-8">
          <div className="border-b border-slate-200 pb-6">
            <div className="flex items-center gap-2 text-sm font-medium text-blue-600">
              <ShieldCheck className="w-4 h-4" aria-hidden="true" />
              <span>Privacy Policy</span>
            </div>
            <h1 className="mt-2 font-display text-3xl sm:text-4xl font-bold tracking-tight text-slate-900">
              Privacy Policy
            </h1>
            <p className="mt-2 text-xs text-slate-500">
              Last updated: December 2026
            </p>
            <p className="mt-4 text-sm sm:text-base text-slate-600 leading-relaxed">
              This Privacy Policy explains how PDFWork AI collects, uses,
              stores, and protects information when you visit or use our
              website and PDF tools.
            </p>
          </div>

          <section className="space-y-3">
            <h2 className="font-display text-lg font-semibold text-slate-900">
              1. Information We Collect
            </h2>
            <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
              You can use the available PDF tools without registering or
              signing in. If you choose to create an account or sign in, we
              use Firebase Authentication to manage that optional account.
              Information associated with it may include your email address
              and account authentication identifiers.
            </p>
            <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
              PDFWork AI does not operate a credit balance, weekly credit
              claims, or per-tool credit deductions. The PDF tools do not
              require an account.
            </p>
            <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
              If you contact us, we may receive the information you include
              in your message, such as your email address and the details of
              your question or support request.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="font-display text-lg font-semibold text-slate-900">
              2. How We Handle PDF Files
            </h2>
            <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
              PDFWork AI provides multiple document-processing tools. File
              handling may depend on the particular tool and how it is
              implemented. Some operations may process documents within
              your browser, while other operations may involve additional
              services or processing methods.
            </p>
            <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
              We do not claim that every tool processes files exclusively
              on your device. Please avoid submitting confidential or
              sensitive documents unless you are comfortable with the
              processing involved in the selected tool.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="font-display text-lg font-semibold text-slate-900">
              3. How We Use Information
            </h2>
            <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
              We use information to provide and maintain our website,
              support optional account authentication, respond to support
              requests, protect our services, and
              troubleshoot technical problems.
            </p>
            <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
              We do not sell personal information to third parties.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="font-display text-lg font-semibold text-slate-900">
              4. Firebase and Third-Party Services
            </h2>
            <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
              PDFWork AI uses Firebase Authentication only when a visitor
              chooses to use the optional account feature. The PDF tools
              remain available without signing in.
            </p>
            <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
              Third-party service providers may process information
              according to their own privacy policies and terms.
              You can learn more about Google's privacy practices at:
              {' '}
              <a
                href="https://policies.google.com/privacy"
                target="_blank"
                rel="noopener noreferrer"
                className="text-blue-700 hover:text-blue-900 underline"
              >
                Google Privacy Policy
              </a>.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="font-display text-lg font-semibold text-slate-900">
              5. Cookies and Browser Storage
            </h2>
            <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
              Our website and authentication services may use cookies,
              browser storage, or similar technologies to support
              functionality, maintain sessions, and improve security.
              You can manage cookies through your browser settings.
              Disabling certain storage technologies may affect some
              website features or account functionality.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="font-display text-lg font-semibold text-slate-900">
              6. Analytics and Advertising
            </h2>
            <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
              At the time of this update, we have not identified an active
              Google Analytics integration in the website's application
              source code.
            </p>
            <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
              Google AdSense is not currently connected to PDFWork AI.
              If advertising services are introduced in the future, this
              policy will be updated to explain relevant advertising
              technologies, cookies, data processing, and available
              privacy choices.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="font-display text-lg font-semibold text-slate-900">
              7. Data Retention and Security
            </h2>
            <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
              Account information is retained as needed to provide
              account-related services and maintain associated records.
              Retention periods may depend on operational, security,
              and legal requirements.
            </p>
            <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
              We use Firebase services and reasonable technical measures
              to help protect account information. However, no website,
              internet transmission, or electronic storage system can
              be guaranteed to be completely secure.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="font-display text-lg font-semibold text-slate-900">
              8. Your Privacy Choices
            </h2>
            <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
              You may contact us to ask about personal information
              associated with your account or to request its correction
              or deletion, subject to applicable legal and operational
              requirements.
            </p>
            <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
              Please do not email passwords, confidential documents,
              or unnecessary sensitive personal information.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="font-display text-lg font-semibold text-slate-900">
              9. Children's Privacy
            </h2>
            <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
              PDFWork AI is not intended to knowingly collect personal
              information from children in circumstances where parental
              consent is required. If you believe a child has provided
              personal information inappropriately, please contact us.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="font-display text-lg font-semibold text-slate-900">
              10. Changes to This Policy
            </h2>
            <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
              We may update this Privacy Policy when our services,
              technology, or legal requirements change. Any updated
              version will be published on this page with a revised
              update date.
            </p>
          </section>

          <section className="space-y-3 border-t border-slate-200 pt-6">
            <h2 className="font-display text-lg font-semibold text-slate-900">
              11. Contact Us
            </h2>
            <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
              If you have questions about this Privacy Policy or how
              your information is handled, contact us:
            </p>
            <a
              href="mailto:aa.digital9898@gmail.com"
              className="text-sm font-semibold text-blue-700 hover:text-blue-900 break-all"
            >
              aa.digital9898@gmail.com
            </a>
          </section>
        </article>
      </div>
    </main>
  );
}
