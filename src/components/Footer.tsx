import type { PageRoute, ToolId } from '../types/pdf';

interface FooterProps {
  onNavigatePage: (page: PageRoute) => void;
  onSelectTool: (tool: ToolId) => void;
}

export function Footer({ onNavigatePage, onSelectTool }: FooterProps) {
  const goToPage = (page: PageRoute) => {
    onNavigatePage(page);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const goToTool = (tool: ToolId) => {
    onNavigatePage('home');
    onSelectTool(tool);
  };

  return (
    <footer className="bg-[#060C1A] border-t border-slate-800/80 text-slate-400">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-12">
        <div className="grid gap-10 md:grid-cols-4">
          <div className="md:col-span-2">
            <p className="font-display text-lg font-bold text-white">PDFWork AI</p>
            <p className="mt-2 text-sm text-slate-300">
              Smart Documents. Smarter Work.
            </p>
            <p className="mt-3 text-sm text-slate-400 max-w-md leading-relaxed">
              Browser-native PDF utilities engineered for speed and document privacy. Merge,
              split, and rotate files directly on your device without server uploads.
            </p>
          </div>

          <div>
            <h4 className="font-display text-sm font-semibold text-white mb-3">
              PDF Tools
            </h4>
            <ul className="grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
              <li>
                <button
                  type="button"
                  onClick={() => goToTool('merge')}
                  className="hover:text-white transition-colors cursor-pointer text-left"
                >
                  Merge PDF
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => goToTool('split')}
                  className="hover:text-white transition-colors cursor-pointer text-left"
                >
                  Split PDF
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => goToTool('rotate')}
                  className="hover:text-white transition-colors cursor-pointer text-left"
                >
                  Rotate PDF
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => goToTool('delete-pages')}
                  className="hover:text-white transition-colors cursor-pointer text-left"
                >
                  Delete Pages
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => goToTool('extract-pages')}
                  className="hover:text-white transition-colors cursor-pointer text-left"
                >
                  Extract Pages
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => goToTool('organize-pages')}
                  className="hover:text-white transition-colors cursor-pointer text-left"
                >
                  Organize PDF
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => goToTool('pdf-to-jpg')}
                  className="hover:text-white transition-colors cursor-pointer text-left"
                >
                  PDF to JPG
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => goToTool('jpg-to-pdf')}
                  className="hover:text-white transition-colors cursor-pointer text-left"
                >
                  JPG to PDF
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => goToTool('watermark')}
                  className="hover:text-white transition-colors cursor-pointer text-left"
                >
                  Watermark
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => goToTool('page-numbers')}
                  className="hover:text-white transition-colors cursor-pointer text-left"
                >
                  Page Numbers
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => goToTool('compress')}
                  className="hover:text-white transition-colors cursor-pointer text-left"
                >
                  Compress PDF
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => goToTool('sign')}
                  className="hover:text-white transition-colors cursor-pointer text-left"
                >
                  Sign PDF
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => goToTool('ocr')}
                  className="hover:text-white transition-colors cursor-pointer text-left"
                >
                  OCR PDF
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => goToTool('protect')}
                  className="hover:text-white transition-colors cursor-pointer text-left"
                >
                  Protect PDF
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => goToTool('pdf-to-word')}
                  className="hover:text-white transition-colors cursor-pointer text-left"
                >
                  PDF to Word
                </button>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="font-display text-sm font-semibold text-white mb-3">
              Company
            </h4>
            <ul className="space-y-2.5 text-sm">
              <li>
                <button
                  type="button"
                  onClick={() => goToPage('home')}
                  className="hover:text-white transition-colors cursor-pointer"
                >
                  Workspace Home
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => goToPage('about')}
                  className="hover:text-white transition-colors cursor-pointer"
                >
                  About PDFWork AI
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => goToPage('privacy')}
                  className="hover:text-white transition-colors cursor-pointer"
                >
                  Privacy Policy
                </button>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 pt-6 border-t border-slate-800/80 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
          <p>© {new Date().getFullYear()} PDFWork AI. All rights reserved.</p>
          <p>Client-side processing · Zero server document storage</p>
        </div>
      </div>
    </footer>
  );
}
