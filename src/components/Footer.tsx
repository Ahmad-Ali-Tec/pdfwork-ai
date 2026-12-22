
import type { PageRoute } from '../types/pdf';
import { Link } from '../seo/router';
import { TOOLS } from '../seo/routes';

interface FooterProps {
  onNavigatePage: (page: PageRoute) => void;
}

export function Footer({ onNavigatePage }: FooterProps) {
  const goToPage = (page: PageRoute) => {
    onNavigatePage(page);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <footer className="bg-[#060C1A] border-t border-slate-800/80 text-slate-400">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-12">
        <div className="grid gap-10 md:grid-cols-4">
          <div className="md:col-span-2">
            <p className="font-display text-lg font-bold text-white">
              PDFWork AI
            </p>

            <p className="mt-2 text-sm text-slate-300">
              Smart Documents. Smarter Work.
            </p>

            <p className="mt-3 text-sm text-slate-400 max-w-md leading-relaxed">
              Access useful online PDF tools for document editing, conversion,
              organization, and management in one convenient workspace.
            </p>
          </div>

          <div>
            <h2 className="font-display text-sm font-semibold text-white mb-3">
              PDF Tools
            </h2>

            <ul className="grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
              {TOOLS.map((t) => (
                <li key={t.path}>
                  <Link to={t.path} className="hover:text-white transition-colors">{t.name}</Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h2 className="font-display text-sm font-semibold text-white mb-3">
              Company
            </h2>

            <ul className="space-y-2.5 text-sm">
              <li>
                <button type="button" onClick={() => goToPage('home')} className="hover:text-white transition-colors cursor-pointer">
                  Workspace Home
                </button>
              </li>
              <li>
                <button type="button" onClick={() => goToPage('about')} className="hover:text-white transition-colors cursor-pointer">
                  About PDFWork AI
                </button>
              </li>
              <li>
                <button type="button" onClick={() => goToPage('privacy')} className="hover:text-white transition-colors cursor-pointer">
                  Privacy Policy
                </button>
              </li>
              <li>
                <button type="button" onClick={() => goToPage('contact')} className="hover:text-white transition-colors cursor-pointer">
                  Contact Us
                </button>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 pt-6 border-t border-slate-800/80 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
          <div className="text-center sm:text-left space-y-1">
            <p>&copy; {new Date().getFullYear()} PDFWork AI. All rights reserved.</p>
            <p className="text-slate-400">
              Built with pride by <span className="font-semibold text-white">Eng. Ahmad Ali</span>
            </p>
          </div>

          <p>Online PDF tools for everyday document tasks</p>
        </div>
      </div>
    </footer>
  );
}
