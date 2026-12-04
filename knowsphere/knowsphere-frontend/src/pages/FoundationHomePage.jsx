import SystemHealthPanel from '../components/SystemHealthPanel.jsx';

const ARCHITECTURE_PILLARS = [
  {
    index: '01.',
    title: 'Spring Boot 3 & Java 21 API',
    description:
      'Layered REST architecture with Spring Security, HttpOnly JWT cookie authentication, Bean Validation, and centralized error handling.',
  },
  {
    index: '02.',
    title: 'Supabase PostgreSQL & pgvector',
    description:
      'Flyway-managed schema with 768-dimension vector storage, HNSW cosine index, and user-isolated match_document_chunks SQL search.',
  },
  {
    index: '03.',
    title: 'Google Gemini via Spring AI',
    description:
      'Dedicated gemini-embedding-001 vectorization paired with gemini-2.5-flash grounded synthesis and gemini-2.5-flash-lite fallback.',
  },
];

export default function FoundationHomePage() {
  return (
    <div className="space-y-14">
      <section className="max-w-3xl space-y-5">
        <p className="text-xs font-medium text-indigo-700 dark:text-indigo-400">
          Phase 1 · Architecture &amp; Foundation
        </p>
        <h1 className="text-balance text-4xl font-bold tracking-tight text-slate-900 sm:text-5xl dark:text-white">
          Your Documents. One Intelligent Conversation.
        </h1>
        <p className="text-base leading-relaxed text-slate-600 dark:text-slate-300">
          KnowSphere indexes your PDF and DOCX documents into Supabase pgvector embeddings and grounds
          every Gemini answer in retrieved source passages with verifiable citations.
        </p>
      </section>

      <section id="architecture" className="grid grid-cols-1 gap-6 md:grid-cols-3">
        {ARCHITECTURE_PILLARS.map((item) => (
          <article
            key={item.title}
            className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900"
          >
            <p className="font-mono text-xs font-medium text-slate-500 dark:text-slate-400">{item.index}</p>
            <h2 className="mt-2 text-base font-semibold text-slate-900 dark:text-white">{item.title}</h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">{item.description}</p>
          </article>
        ))}
      </section>

      <section id="pipeline" className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
        <h2 className="text-base font-semibold text-slate-900 dark:text-white">End-to-End Retrieval Pipeline</h2>
        <ol className="mt-4 grid grid-cols-1 gap-4 text-sm text-slate-600 sm:grid-cols-2 lg:grid-cols-4 dark:text-slate-300">
          <li>
            <span className="font-semibold text-slate-900 dark:text-white">1. Ingest &amp; Store</span>
            <p className="mt-1 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
              Validate PDF/DOCX uploads, persist originals in Supabase Storage, and extract paged text.
            </p>
          </li>
          <li>
            <span className="font-semibold text-slate-900 dark:text-white">2. Chunk &amp; Embed</span>
            <p className="mt-1 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
              Split into ~1,000-token overlapping chunks and embed via gemini-embedding-001 (768 dims).
            </p>
          </li>
          <li>
            <span className="font-semibold text-slate-900 dark:text-white">3. Semantic Search</span>
            <p className="mt-1 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
              Query pgvector cosine similarity scoped strictly to the authenticated user and selected files.
            </p>
          </li>
          <li>
            <span className="font-semibold text-slate-900 dark:text-white">4. Grounded Answer</span>
            <p className="mt-1 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
              Generate answers with gemini-2.5-flash and persist real document citations and excerpts.
            </p>
          </li>
        </ol>
      </section>

      <div id="health">
        <SystemHealthPanel />
      </div>
    </div>
  );
}
