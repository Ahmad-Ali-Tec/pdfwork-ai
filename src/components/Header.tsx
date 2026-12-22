import { useState } from 'react';
import { ChevronDown, FileText, Menu, X } from 'lucide-react';
import type { PageRoute, ToolId } from '../types/pdf';

interface HeaderProps {
  currentPage: PageRoute;
  onNavigatePage: (page: PageRoute) => void;
  onSelectTool: (tool: ToolId) => void;
  onAuthClick: () => void;
  userEmail: string | null;
  authLoading: boolean;
  onLogout: () => void;
}

const TOOL_LINKS: Array<{ label: string; id: ToolId; group: string; soon?: boolean }> = [
  { label: 'Merge PDF', id: 'merge', group: 'Organize' },
  { label: 'Split PDF', id: 'split', group: 'Organize' },
  { label: 'Rotate PDF', id: 'rotate', group: 'Organize' },
  { label: 'Delete Pages', id: 'delete-pages', group: 'Organize' },
  { label: 'Extract Pages', id: 'extract-pages', group: 'Organize' },
  { label: 'Organize PDF', id: 'organize-pages', group: 'Organize' },
  { label: 'PDF to JPG', id: 'pdf-to-jpg', group: 'Convert' },
  { label: 'JPG to PDF', id: 'jpg-to-pdf', group: 'Convert' },
  { label: 'PDF to Word', id: 'pdf-to-word', group: 'Convert' },
  { label: 'Word to PDF', id: 'word-to-pdf', group: 'Convert', soon: true },
  { label: 'Watermark PDF', id: 'watermark', group: 'Edit' },
  { label: 'Page Numbers', id: 'page-numbers', group: 'Edit' },
  { label: 'Sign PDF', id: 'sign', group: 'Edit' },
  { label: 'Compress PDF', id: 'compress', group: 'Optimize & Secure' },
  { label: 'OCR PDF', id: 'ocr', group: 'Optimize & Secure' },
  { label: 'Protect PDF', id: 'protect', group: 'Optimize & Secure' },
];
const TOOL_GROUPS = ['Organize', 'Convert', 'Edit', 'Optimize & Secure'];

export function Header({ currentPage, onNavigatePage, onSelectTool, onAuthClick, userEmail, authLoading, onLogout }: HeaderProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [toolsOpen, setToolsOpen] = useState(false);

  const handleToolClick = (tool: ToolId) => {
    setMobileOpen(false);
    setToolsOpen(false);
    onNavigatePage('home');
    onSelectTool(tool);
  };
  const handlePageClick = (page: PageRoute) => {
    setMobileOpen(false);
    setToolsOpen(false);
    onNavigatePage(page);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <header className="sticky top-0 z-50 border-b border-white/10 bg-[#081022]/95 text-white shadow-[0_4px_24px_rgba(8,16,34,0.12)] backdrop-blur-xl">
      <div className="mx-auto flex h-[72px] max-w-7xl items-center justify-between gap-3 px-4 sm:px-6">
        <button type="button" onClick={() => handlePageClick('home')} className="flex shrink-0 items-center gap-2.5 rounded-lg text-left focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-blue-400">
          <span className="relative flex h-9 w-9 items-center justify-center rounded-xl bg-blue-600 shadow-lg shadow-blue-950/30">
            <FileText className="h-5 w-5 text-white" strokeWidth={1.8} />
            <span className="absolute right-1 top-1 h-2 w-2 border-l border-b border-blue-200" />
          </span>
          <span className="font-display text-[17px] font-extrabold tracking-tight sm:text-lg">PDFWork <span className="text-blue-400">AI</span></span>
        </button>

        <nav aria-label="Primary navigation" className="hidden items-center gap-1 md:flex">
          <div className="relative">
            <button type="button" aria-expanded={toolsOpen} onClick={() => setToolsOpen((value) => !value)} className="inline-flex min-h-11 items-center gap-2 rounded-xl px-4 text-sm font-semibold text-slate-200 transition-colors hover:bg-white/8 hover:text-white focus-visible:outline-2 focus-visible:outline-blue-400">
              Tools <ChevronDown className={`h-4 w-4 transition-transform ${toolsOpen ? 'rotate-180' : ''}`} />
            </button>
            {toolsOpen && (
              <div className="absolute left-0 top-full mt-3 w-[min(720px,90vw)] rounded-2xl border border-slate-200 bg-white p-5 text-slate-900 shadow-2xl shadow-slate-950/20">
                <div className="grid grid-cols-4 gap-5">
                  {TOOL_GROUPS.map((group) => (
                    <div key={group}>
                      <p className="mb-2 text-[11px] font-extrabold uppercase tracking-wider text-slate-400">{group}</p>
                      <div className="space-y-1">
                        {TOOL_LINKS.filter((tool) => tool.group === group).map((tool) => (
                          <button key={tool.id} type="button" onClick={() => handleToolClick(tool.id)} className="flex min-h-10 w-full items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left text-xs font-semibold text-slate-700 transition-colors hover:bg-blue-50 hover:text-blue-700 focus-visible:outline-2 focus-visible:outline-blue-600">
                            <span>{tool.label}</span>{tool.soon && <span className="text-[9px] font-bold uppercase text-slate-400">Soon</span>}
                          </button>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
          <button type="button" onClick={() => handlePageClick('about')} className={`min-h-11 rounded-xl px-4 text-sm font-semibold transition-colors hover:bg-white/8 hover:text-white focus-visible:outline-2 focus-visible:outline-blue-400 ${currentPage === 'about' ? 'text-white' : 'text-slate-300'}`}>About</button>
        </nav>

        <div className="hidden shrink-0 items-center gap-3 md:flex">
          <span className="rounded-full border border-emerald-400/20 bg-emerald-400/10 px-3 py-1.5 text-[11px] font-bold tracking-wide text-emerald-300">FREE</span>
          {authLoading ? <span className="text-xs text-slate-400">Checking account…</span> : userEmail ? (
            <>
              <span className="max-w-[170px] truncate text-xs text-slate-300">{userEmail}</span>
              <button type="button" onClick={onLogout} className="min-h-11 rounded-xl border border-white/15 px-4 text-sm font-semibold text-slate-200 transition-colors hover:bg-white/8 focus-visible:outline-2 focus-visible:outline-blue-400">Logout</button>
            </>
          ) : (
            <button type="button" onClick={onAuthClick} className="min-h-11 rounded-xl bg-blue-600 px-5 text-sm font-bold text-white shadow-sm transition-colors hover:bg-blue-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-300">Login</button>
          )}
        </div>

        <button type="button" onClick={() => setMobileOpen((value) => !value)} aria-expanded={mobileOpen} aria-label={mobileOpen ? 'Close menu' : 'Open menu'} className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-white/15 text-slate-100 transition-colors hover:bg-white/8 focus-visible:outline-2 focus-visible:outline-blue-400 md:hidden">
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {mobileOpen && (
        <div className="max-h-[calc(100vh-72px)] overflow-y-auto border-t border-white/10 bg-[#0b1730] px-4 pb-6 pt-4 md:hidden">
          <p className="px-2 pb-2 text-[11px] font-bold uppercase tracking-wider text-slate-500">All tools</p>
          <div className="grid grid-cols-2 gap-1">
            {TOOL_LINKS.map((tool) => <button key={tool.id} type="button" onClick={() => handleToolClick(tool.id)} className="flex min-h-11 items-center justify-between gap-1 rounded-lg px-2.5 text-left text-xs font-semibold text-slate-200 hover:bg-white/8 focus-visible:outline-2 focus-visible:outline-blue-400"><span>{tool.label}</span>{tool.soon && <span className="text-[9px] text-slate-500">Soon</span>}</button>)}
          </div>
          <div className="my-3 border-t border-white/10" />
          <button type="button" onClick={() => handlePageClick('about')} className="min-h-11 w-full rounded-lg px-2.5 text-left text-sm font-semibold text-slate-200 hover:bg-white/8">About</button>
          {userEmail ? <button type="button" onClick={() => { onLogout(); setMobileOpen(false); }} className="mt-2 min-h-11 w-full rounded-xl border border-white/15 px-4 text-sm font-semibold text-white">Logout · {userEmail}</button> : <button type="button" onClick={() => { onAuthClick(); setMobileOpen(false); }} className="mt-2 min-h-11 w-full rounded-xl bg-blue-600 px-4 text-sm font-bold text-white">Login</button>}
        </div>
      )}
    </header>
  );
}
