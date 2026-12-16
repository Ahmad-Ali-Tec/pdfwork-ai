import { useState } from 'react';
import { Menu, X } from 'lucide-react';
import type { PageRoute, ToolId } from '../types/pdf';

interface HeaderProps {
  currentPage: PageRoute;
  onNavigatePage: (page: PageRoute) => void;
  onSelectTool: (tool: ToolId) => void;
}

export function Header({ currentPage, onNavigatePage, onSelectTool }: HeaderProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleToolClick = (tool: ToolId) => {
    setMobileOpen(false);
    onNavigatePage('home');
    onSelectTool(tool);
  };

  const handlePageClick = (page: PageRoute) => {
    setMobileOpen(false);
    onNavigatePage(page);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const scrollToTools = () => {
    setMobileOpen(false);
    onNavigatePage('home');
    setTimeout(() => {
      document.getElementById('popular-tools')?.scrollIntoView({ behavior: 'smooth' });
    }, 40);
  };

  return (
    <header className="sticky top-0 z-40 bg-[#081022]/95 backdrop-blur-md border-b border-slate-800/80">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single-line Brand Wordmark */}
        <button
          type="button"
          onClick={() => handlePageClick('home')}
          className="flex items-center gap-2.5 text-left whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-blue-500 rounded-md"
        >
          <svg
            width="28"
            height="28"
            viewBox="0 0 28 28"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            aria-hidden="true"
            className="shrink-0"
          >
            <rect width="28" height="28" rx="7" fill="#2563EB" />
            <path
              d="M9 7.5H15.5L19.5 11.5V20.5H9V7.5Z"
              stroke="white"
              strokeWidth="1.75"
              strokeLinejoin="round"
            />
            <path
              d="M15 7.5V12H19.5"
              stroke="white"
              strokeWidth="1.75"
              strokeLinejoin="round"
            />
            <path
              d="M11.5 15.5H16.5"
              stroke="white"
              strokeWidth="1.75"
              strokeLinecap="round"
            />
          </svg>
          <span className="font-display text-lg font-bold tracking-tight text-white">
            PDFWork AI
          </span>
        </button>

        {/* Zone 2: 5 concise single-line text nav links */}
        <nav
          aria-label="Primary"
          className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-300"
        >
          <button
            type="button"
            onClick={scrollToTools}
            className="hover:text-white hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Tools
          </button>
          <button
            type="button"
            onClick={() => handleToolClick('merge')}
            className="hover:text-white hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Merge
          </button>
          <button
            type="button"
            onClick={() => handleToolClick('split')}
            className="hover:text-white hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Split
          </button>
          <button
            type="button"
            onClick={() => handleToolClick('rotate')}
            className="hover:text-white hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Rotate
          </button>
          <button
            type="button"
            onClick={() => handlePageClick('about')}
            className={`hover:text-white hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              currentPage === 'about' ? 'text-white underline' : ''
            }`}
          >
            About
          </button>
        </nav>

        {/* Zone 3: 1 Primary Action + mobile drawer toggle */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => handleToolClick('merge')}
            className="hidden sm:inline-flex items-center justify-center rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-500 transition-colors whitespace-nowrap shrink-0 min-h-[40px] cursor-pointer"
          >
            Open Workspace
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-expanded={mobileOpen}
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            className="md:hidden inline-flex items-center justify-center w-11 h-11 rounded-xl border border-slate-700 text-slate-200 hover:bg-slate-800 transition-colors cursor-pointer"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="md:hidden border-t border-slate-800 bg-[#081022] px-4 py-4 space-y-2">
          <button
            type="button"
            onClick={scrollToTools}
            className="block w-full text-left rounded-lg px-3 py-2.5 text-sm font-medium text-slate-200 hover:bg-slate-800/70 cursor-pointer"
          >
            Tools
          </button>
          <button
            type="button"
            onClick={() => handleToolClick('merge')}
            className="block w-full text-left rounded-lg px-3 py-2.5 text-sm font-medium text-slate-200 hover:bg-slate-800/70 cursor-pointer"
          >
            Merge PDF
          </button>
          <button
            type="button"
            onClick={() => handleToolClick('split')}
            className="block w-full text-left rounded-lg px-3 py-2.5 text-sm font-medium text-slate-200 hover:bg-slate-800/70 cursor-pointer"
          >
            Split PDF
          </button>
          <button
            type="button"
            onClick={() => handleToolClick('rotate')}
            className="block w-full text-left rounded-lg px-3 py-2.5 text-sm font-medium text-slate-200 hover:bg-slate-800/70 cursor-pointer"
          >
            Rotate PDF
          </button>
          <button
            type="button"
            onClick={() => handlePageClick('about')}
            className="block w-full text-left rounded-lg px-3 py-2.5 text-sm font-medium text-slate-200 hover:bg-slate-800/70 cursor-pointer"
          >
            About
          </button>
          <button
            type="button"
            onClick={() => handlePageClick('privacy')}
            className="block w-full text-left rounded-lg px-3 py-2.5 text-sm font-medium text-slate-200 hover:bg-slate-800/70 cursor-pointer"
          >
            Privacy Policy
          </button>
        </div>
      )}
    </header>
  );
}
