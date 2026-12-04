import { Link, Outlet } from 'react-router-dom';
import ThemeToggle from '../components/ThemeToggle.jsx';

export default function RootLayout() {
  return (
    <div className="flex min-h-screen flex-col bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/95 backdrop-blur dark:border-slate-800 dark:bg-slate-950/95">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-8 px-6">
          <Link
            to="/"
            className="text-lg font-bold tracking-tight text-slate-900 dark:text-white whitespace-nowrap shrink-0"
          >
            KnowSphere
          </Link>

          <nav className="hidden items-center gap-6 text-sm font-medium text-slate-600 md:flex dark:text-slate-300">
            <a href="#architecture" className="transition-colors hover:text-slate-900 dark:hover:text-white whitespace-nowrap shrink-0">
              Architecture
            </a>
            <a href="#pipeline" className="transition-colors hover:text-slate-900 dark:hover:text-white whitespace-nowrap shrink-0">
              RAG Pipeline
            </a>
            <a href="#health" className="transition-colors hover:text-slate-900 dark:hover:text-white whitespace-nowrap shrink-0">
              System Check
            </a>
          </nav>

          <div className="flex items-center gap-3 shrink-0">
            <ThemeToggle />
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-6 py-12">
        <Outlet />
      </main>

      <footer className="border-t border-slate-200 bg-white py-6 dark:border-slate-800 dark:bg-slate-950">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-6 text-xs text-slate-500 dark:text-slate-400">
          <span>KnowSphere — Document Intelligence &amp; Retrieval-Augmented Generation</span>
          <span>Phase 1 Foundation · React JS · Spring Boot 3 · Gemini · Supabase pgvector</span>
        </div>
      </footer>
    </div>
  );
}
