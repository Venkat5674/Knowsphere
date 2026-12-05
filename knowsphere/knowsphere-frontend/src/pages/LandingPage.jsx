import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowUp,
  Database,
  FileText,
  FileUp,
  Menu,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react';
import { useAuth } from '../hooks/useAuth.js';
import ThemeToggle from '../components/ThemeToggle.jsx';

const STARTER_PROMPTS = [
  'Summarize the key points across my PDFs',
  'Extract deadlines, owners, and action items',
  'Compare policies and highlight differences',
  'Explain complex sections in plain language',
];

const CAPABILITIES = [
  {
    icon: FileUp,
    title: 'Multi-Format Ingestion',
    description: 'Upload PDF and DOCX files with drag-and-drop progress and private Supabase Storage.',
  },
  {
    icon: Database,
    title: 'Semantic Vector Search',
    description: '768-dimension gemini-embedding-001 vectors indexed in PostgreSQL pgvector HNSW.',
  },
  {
    icon: ShieldCheck,
    title: 'Verifiable Page Citations',
    description: 'Every structured answer links to source filenames, page numbers, and passage excerpts.',
  },
];

export default function LandingPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [prompt, setPrompt] = useState('');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const launchChatWithPrompt = (text) => {
    const trimmed = (text || '').trim();
    if (!trimmed) return;

    if (user) {
      navigate('/chat', { state: { initialQuestion: trimmed } });
    } else {
      navigate('/login', { state: { from: '/chat', initialQuestion: trimmed } });
    }
  };

  const handleKeyDown = (event) => {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      launchChatWithPrompt(prompt);
    }
  };

  return (
    <div className="flex min-h-dvh flex-col bg-white text-[#0d0d0d] dark:bg-[#212121] dark:text-[#ececec]">
      {/* Minimal ChatGPT-style Top Bar */}
      <header className="sticky top-0 z-30 bg-white/90 backdrop-blur-md dark:bg-[#212121]/90">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
          <Link to="/" className="flex items-center gap-2.5 whitespace-nowrap shrink-0">
            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#0d0d0d] text-white dark:bg-white dark:text-[#0d0d0d]">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            </span>
            <span className="text-sm font-semibold tracking-tight text-[#0d0d0d] dark:text-white">
              KnowSphere
            </span>
          </Link>

          <nav className="hidden items-center gap-6 text-xs font-medium text-[#555555] md:flex dark:text-[#b4b4b4]">
            <a href="#capabilities" className="transition-colors hover:text-[#0d0d0d] dark:hover:text-white">
              Capabilities
            </a>
            {user && (
              <>
                <Link to="/dashboard" className="transition-colors hover:text-[#0d0d0d] dark:hover:text-white">
                  Overview
                </Link>
                <Link to="/documents" className="transition-colors hover:text-[#0d0d0d] dark:hover:text-white">
                  Documents
                </Link>
              </>
            )}
          </nav>

          <div className="flex items-center gap-2">
            <ThemeToggle />
            {user ? (
              <Link
                to="/chat"
                className="hidden h-9 items-center rounded-full bg-[#0d0d0d] px-4 text-xs font-medium text-white transition-opacity hover:opacity-85 sm:inline-flex dark:bg-white dark:text-[#0d0d0d] whitespace-nowrap"
              >
                Open AI Chat
              </Link>
            ) : (
              <>
                <Link
                  to="/login"
                  className="hidden h-9 items-center rounded-full px-3.5 text-xs font-medium text-[#0d0d0d] transition-colors hover:bg-black/[0.05] sm:inline-flex dark:text-[#ececec] dark:hover:bg-white/[0.08] whitespace-nowrap"
                >
                  Log in
                </Link>
                <Link
                  to="/register"
                  className="hidden h-9 items-center rounded-full bg-[#0d0d0d] px-4 text-xs font-medium text-white transition-opacity hover:opacity-85 sm:inline-flex dark:bg-white dark:text-[#0d0d0d] whitespace-nowrap"
                >
                  Sign up
                </Link>
              </>
            )}

            <button
              type="button"
              onClick={() => setMobileNavOpen((prev) => !prev)}
              aria-label="Toggle navigation menu"
              className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-black/10 text-[#444444] md:hidden dark:border-white/15 dark:text-[#d4d4d4]"
            >
              {mobileNavOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
          </div>
        </div>

        {mobileNavOpen && (
          <div className="border-t border-black/[0.08] bg-white px-4 py-4 md:hidden dark:border-white/[0.08] dark:bg-[#212121]">
            <div className="flex flex-col gap-2.5 text-sm font-medium">
              <a href="#capabilities" onClick={() => setMobileNavOpen(false)} className="py-1 text-[#444444] dark:text-[#d4d4d4]">
                Capabilities
              </a>
              {user ? (
                <>
                  <Link to="/chat" onClick={() => setMobileNavOpen(false)} className="inline-flex h-10 items-center justify-center rounded-full bg-[#0d0d0d] text-xs font-medium text-white dark:bg-white dark:text-[#0d0d0d]">
                    Open AI Chat
                  </Link>
                  <Link to="/dashboard" onClick={() => setMobileNavOpen(false)} className="py-1 text-[#444444] dark:text-[#d4d4d4]">
                    Overview
                  </Link>
                </>
              ) : (
                <>
                  <Link to="/login" onClick={() => setMobileNavOpen(false)} className="inline-flex h-10 items-center justify-center rounded-full border border-black/15 text-xs font-medium text-[#0d0d0d] dark:border-white/15 dark:text-white">
                    Log in
                  </Link>
                  <Link to="/register" onClick={() => setMobileNavOpen(false)} className="inline-flex h-10 items-center justify-center rounded-full bg-[#0d0d0d] text-xs font-medium text-white dark:bg-white dark:text-[#0d0d0d]">
                    Sign up
                  </Link>
                </>
              )}
            </div>
          </div>
        )}
      </header>

      {/* Center of Attraction: New AI Chat Hero Stage */}
      <main className="flex flex-1 flex-col">
        <section className="flex min-h-[calc(100dvh-3.5rem)] flex-col items-center justify-center px-4 py-12 sm:px-6">
          <div className="w-full max-w-[46rem] text-center">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-black/10 bg-[#f9f9f9] px-3 py-1 text-xs font-medium text-[#555555] dark:border-white/10 dark:bg-[#2f2f2f] dark:text-[#d4d4d4]">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              New AI Document Chat
            </span>

            <h1 className="mt-5 text-balance text-3xl font-semibold tracking-tight text-[#0d0d0d] sm:text-4xl dark:text-white">
              What can I help you find?
            </h1>
            <p className="mx-auto mt-2.5 max-w-xl text-sm text-[#666666] dark:text-[#b4b4b4]">
              Start a grounded AI conversation over your PDF and DOCX knowledge base with real page-level citations.
            </p>

            {/* Centered ChatGPT Floating Prompt Pill */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                launchChatWithPrompt(prompt);
              }}
              className="mt-7 text-left"
            >
              <div className="rounded-[26px] border border-black/10 bg-[#f4f4f4] px-4 pt-3.5 pb-3 shadow-sm transition-colors focus-within:border-black/25 dark:border-white/10 dark:bg-[#2f2f2f] dark:focus-within:border-white/25">
                <textarea
                  rows={2}
                  value={prompt}
                  onChange={(e) => setPrompt(e.target.value)}
                  onKeyDown={handleKeyDown}
                  placeholder="Ask anything about your documents..."
                  aria-label="Start a new AI chat"
                  className="max-h-36 min-h-12 w-full resize-none bg-transparent text-[15px] leading-relaxed text-[#0d0d0d] outline-none placeholder:text-[#737373] dark:text-[#ececec] dark:placeholder:text-[#9a9a9a]"
                />

                <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Link
                      to={user ? '/documents' : '/register'}
                      className="inline-flex h-8 items-center gap-1.5 rounded-full border border-black/10 bg-white px-3 text-xs font-medium text-[#444444] transition-colors hover:bg-black/[0.04] dark:border-white/10 dark:bg-[#212121] dark:text-[#d4d4d4] dark:hover:bg-white/[0.08]"
                    >
                      <FileText className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{user ? 'Manage docs' : 'Upload PDF / DOCX'}</span>
                    </Link>
                  </div>

                  <button
                    type="submit"
                    disabled={!prompt.trim()}
                    aria-label="Start AI chat"
                    className="flex h-8 w-8 items-center justify-center rounded-full bg-[#0d0d0d] text-white transition-opacity hover:opacity-85 disabled:opacity-25 dark:bg-white dark:text-[#0d0d0d]"
                  >
                    <ArrowUp className="h-4 w-4 stroke-[2.25]" aria-hidden="true" />
                  </button>
                </div>
              </div>
            </form>

            {/* Quick Starter Chips */}
            <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
              {STARTER_PROMPTS.map((item) => (
                <button
                  key={item}
                  type="button"
                  onClick={() => launchChatWithPrompt(item)}
                  className="rounded-full border border-black/10 bg-white px-3.5 py-2 text-xs text-[#444444] transition-colors hover:bg-[#f4f4f4] hover:text-[#0d0d0d] dark:border-white/10 dark:bg-[#212121] dark:text-[#b4b4b4] dark:hover:bg-[#2f2f2f] dark:hover:text-white"
                >
                  {item}
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* Compact Capabilities Strip Below the Fold */}
        <section
          id="capabilities"
          className="border-t border-black/[0.08] bg-[#f9f9f9] py-14 dark:border-white/[0.08] dark:bg-[#171717]"
        >
          <div className="mx-auto max-w-5xl px-4 sm:px-6">
            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
              {CAPABILITIES.map(({ icon: Icon, title, description }) => (
                <article
                  key={title}
                  className="rounded-2xl border border-black/10 bg-white p-5 dark:border-white/10 dark:bg-[#212121]"
                >
                  <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#f4f4f4] text-[#0d0d0d] dark:bg-[#2f2f2f] dark:text-white">
                    <Icon className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <h2 className="mt-3.5 text-sm font-semibold text-[#0d0d0d] dark:text-white">{title}</h2>
                  <p className="mt-1.5 text-xs leading-relaxed text-[#666666] dark:text-[#b4b4b4]">
                    {description}
                  </p>
                </article>
              ))}
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-black/[0.08] py-6 dark:border-white/[0.08]">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-4 px-4 text-xs text-[#666666] sm:px-6 dark:text-[#9a9a9a]">
          <span>KnowSphere · AI Document Intelligence</span>
          <div className="flex items-center gap-5">
            <Link to="/login" className="hover:text-[#0d0d0d] dark:hover:text-white">Log in</Link>
            <Link to="/register" className="hover:text-[#0d0d0d] dark:hover:text-white">Sign up</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
