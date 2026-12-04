import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { useAuth } from '../hooks/useAuth.js';

const FEATURES = [
  {
    index: '01.',
    title: 'Multi-Format Ingestion',
    description:
      'Upload PDF and DOCX files with drag-and-drop progress, MIME and file-signature validation, and durable Supabase Storage persistence.',
  },
  {
    index: '02.',
    title: 'Semantic Vector Search',
    description:
      'Documents are split into overlapping ~1,000-token chunks, embedded via gemini-embedding-001 (768 dimensions), and indexed in pgvector HNSW.',
  },
  {
    index: '03.',
    title: 'Grounded Gemini Answers',
    description:
      'Gemini 2.5 Flash synthesizes concise answers strictly from retrieved passages—never fabricating facts or missing citations.',
  },
  {
    index: '04.',
    title: 'Verifiable Source Citations',
    description:
      'Every assistant response links directly to source document names, page numbers when available, relevance scores, and expandable excerpts.',
  },
];

const WORKFLOW_STEPS = [
  { step: '01', title: 'Upload Documents', detail: 'Drop PDF or DOCX files into your private workspace.' },
  { step: '02', title: 'Extract & Embed', detail: 'Apache PDFBox & POI extract text; Gemini generates 768-d vectors.' },
  { step: '03', title: 'Scope Your Question', detail: 'Query all processed documents, a single file, or a custom selection.' },
  { step: '04', title: 'Review Cited Answers', detail: 'Inspect markdown answers alongside expandable passage citations.' },
];

const TECH_STACK = [
  { layer: 'Frontend', stack: 'React 19 (.jsx), Vite, React Router, Axios, Tailwind CSS v4, React Markdown' },
  { layer: 'Backend', stack: 'Java 21, Spring Boot 3.4.5, Spring Security (HttpOnly JWT), Spring Data JPA' },
  { layer: 'AI & Embeddings', stack: 'Spring AI 1.1.0, Gemini 2.5 Flash / Flash-Lite, gemini-embedding-001 (768d)' },
  { layer: 'Database & Storage', stack: 'Supabase PostgreSQL, pgvector HNSW Cosine Index, Flyway, Supabase Storage' },
];

export default function LandingPage() {
  const { user } = useAuth();

  return (
    <div className="min-h-screen bg-white text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      {/* 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/95 backdrop-blur dark:border-slate-800 dark:bg-slate-950/95">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-8 px-6">
          <Link to="/" className="text-lg font-bold tracking-tight text-slate-900 dark:text-white whitespace-nowrap shrink-0">
            KnowSphere
          </Link>

          <nav className="hidden items-center gap-6 text-sm font-medium text-slate-600 md:flex dark:text-slate-300">
            <a href="#features" className="transition-colors hover:text-slate-900 dark:hover:text-white whitespace-nowrap shrink-0">
              Features
            </a>
            <a href="#how-it-works" className="transition-colors hover:text-slate-900 dark:hover:text-white whitespace-nowrap shrink-0">
              How It Works
            </a>
            <a href="#stack" className="transition-colors hover:text-slate-900 dark:hover:text-white whitespace-nowrap shrink-0">
              Architecture
            </a>
            <Link to="/login" className="transition-colors hover:text-slate-900 dark:hover:text-white whitespace-nowrap shrink-0">
              Sign In
            </Link>
          </nav>

          <Link
            to={user ? '/dashboard' : '/register'}
            className="inline-flex h-10 items-center gap-2 rounded-lg bg-slate-900 px-4 text-xs font-medium text-white transition-colors hover:bg-slate-800 dark:bg-indigo-600 dark:hover:bg-indigo-500 whitespace-nowrap shrink-0"
          >
            <span>{user ? 'Open Workspace' : 'Get Started'}</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>
      </header>

      <main>
        {/* Hero */}
        <section className="mx-auto max-w-6xl px-6 py-20 lg:py-28">
          <div className="max-w-3xl space-y-6">
            <p className="text-xs font-semibold text-indigo-700 dark:text-indigo-400">
              AI Document Intelligence &amp; Retrieval-Augmented Generation
            </p>
            <h1 className="text-balance text-4xl font-bold tracking-tight text-slate-900 sm:text-5xl lg:text-6xl dark:text-white">
              Your Documents. One Intelligent Conversation.
            </h1>
            <p className="max-w-2xl text-base leading-relaxed text-slate-600 sm:text-lg dark:text-slate-300">
              Upload PDF and DOCX documents, index semantic embeddings in Supabase pgvector, and ask
              complex questions backed by Google Gemini answers and verifiable page-level citations.
            </p>
            <div className="flex flex-wrap items-center gap-4 pt-2">
              <Link
                to={user ? '/dashboard' : '/register'}
                className="inline-flex h-11 items-center gap-2 rounded-lg bg-indigo-600 px-5 text-sm font-medium text-white transition-colors hover:bg-indigo-700 whitespace-nowrap shrink-0"
              >
                <span>{user ? 'Go to Dashboard' : 'Get Started'}</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link
                to="/login"
                className="inline-flex h-11 items-center rounded-lg border border-slate-200 px-5 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-800 dark:text-slate-200 dark:hover:bg-slate-900 whitespace-nowrap shrink-0"
              >
                Sign In to Workspace
              </Link>
            </div>
          </div>
        </section>

        {/* Features */}
        <section id="features" className="border-t border-slate-200 bg-slate-50/70 py-20 dark:border-slate-800 dark:bg-slate-900/40">
          <div className="mx-auto max-w-6xl px-6">
            <div className="max-w-2xl">
              <h2 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
                Built for grounded document intelligence
              </h2>
              <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
                Strict per-user isolation, real vector retrieval, and citation transparency across every conversation.
              </p>
            </div>

            <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-2">
              {FEATURES.map((feature) => (
                <article
                  key={feature.title}
                  className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900"
                >
                  <p className="font-mono text-xs text-slate-500 dark:text-slate-400">{feature.index}</p>
                  <h3 className="mt-2 text-base font-semibold text-slate-900 dark:text-white">{feature.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                    {feature.description}
                  </p>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* How It Works */}
        <section id="how-it-works" className="border-t border-slate-200 py-20 dark:border-slate-800">
          <div className="mx-auto max-w-6xl px-6">
            <h2 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">How It Works</h2>
            <div className="mt-10 grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-4">
              {WORKFLOW_STEPS.map((item) => (
                <div key={item.step} className="border-t border-slate-200 pt-5 dark:border-slate-800">
                  <span className="font-mono text-xs font-medium text-indigo-600 dark:text-indigo-400">
                    {item.step}
                  </span>
                  <h3 className="mt-2 text-base font-semibold text-slate-900 dark:text-white">{item.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">{item.detail}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Tech Stack */}
        <section id="stack" className="border-t border-slate-200 bg-slate-50/70 py-20 dark:border-slate-800 dark:bg-slate-900/40">
          <div className="mx-auto max-w-6xl px-6">
            <h2 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">Technology Stack</h2>
            <div className="mt-8 overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
              <dl className="divide-y divide-slate-200 dark:divide-slate-800">
                {TECH_STACK.map((row) => (
                  <div key={row.layer} className="grid grid-cols-1 gap-2 px-6 py-4 sm:grid-cols-12">
                    <dt className="text-xs font-semibold text-slate-900 sm:col-span-3 dark:text-white">
                      {row.layer}
                    </dt>
                    <dd className="text-sm text-slate-600 sm:col-span-9 dark:text-slate-300">{row.stack}</dd>
                  </div>
                ))}
              </dl>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-slate-200 py-8 dark:border-slate-800">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-6 text-xs text-slate-500 dark:text-slate-400">
          <span>KnowSphere · AI Document Intelligence Platform</span>
          <div className="flex items-center gap-6">
            <Link to="/login" className="hover:text-slate-900 dark:hover:text-white">Sign In</Link>
            <Link to="/register" className="hover:text-slate-900 dark:hover:text-white">Create Account</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
