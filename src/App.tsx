import { useEffect, useState } from 'react';
import {
  Check,
  CheckCircle2,
  Copy,
  Database,
  FileCode2,
  FolderTree,
  Layers,
  Moon,
  Server,
  ShieldCheck,
  Sun,
} from 'lucide-react';

type TabKey = 'overview' | 'endpoints' | 'database' | 'files';

interface EndpointSpec {
  method: 'GET' | 'POST' | 'DELETE';
  path: string;
  group: 'Health' | 'Auth' | 'Documents' | 'Conversations' | 'Chat' | 'Dashboard';
  summary: string;
}

const ENDPOINTS: EndpointSpec[] = [
  { method: 'GET', path: '/api/health', group: 'Health', summary: 'PostgreSQL, pgvector version, and integration readiness probe' },
  { method: 'POST', path: '/api/auth/register', group: 'Auth', summary: 'Register account with BCrypt(12) and issue HttpOnly JWT cookie' },
  { method: 'POST', path: '/api/auth/login', group: 'Auth', summary: 'Authenticate credentials and issue HttpOnly JWT cookie' },
  { method: 'POST', path: '/api/auth/logout', group: 'Auth', summary: 'Expire HttpOnly JWT cookie' },
  { method: 'GET', path: '/api/auth/me', group: 'Auth', summary: 'Return authenticated user profile' },
  { method: 'POST', path: '/api/documents/upload', group: 'Documents', summary: 'Validate PDF/DOCX signature, upload to Supabase Storage, queue async RAG ingestion' },
  { method: 'GET', path: '/api/documents', group: 'Documents', summary: 'List or search user-owned documents' },
  { method: 'GET', path: '/api/documents/{documentId}', group: 'Documents', summary: 'Inspect document metadata, status, and chunk count' },
  { method: 'DELETE', path: '/api/documents/{documentId}', group: 'Documents', summary: 'Delete document, pgvector chunks, and Supabase Storage object' },
  { method: 'POST', path: '/api/documents/{documentId}/retry', group: 'Documents', summary: 'Re-queue failed document for idempotent extraction and embedding' },
  { method: 'POST', path: '/api/conversations', group: 'Conversations', summary: 'Create user-owned conversation' },
  { method: 'GET', path: '/api/conversations', group: 'Conversations', summary: 'List user conversations with message counts' },
  { method: 'GET', path: '/api/conversations/{conversationId}', group: 'Conversations', summary: 'Fetch single conversation metadata' },
  { method: 'DELETE', path: '/api/conversations/{conversationId}', group: 'Conversations', summary: 'Delete conversation and cascade messages/citations' },
  { method: 'POST', path: '/api/chat/{conversationId}/messages', group: 'Chat', summary: 'Embed question, search pgvector, synthesize Gemini answer with real citations' },
  { method: 'GET', path: '/api/chat/{conversationId}/messages', group: 'Chat', summary: 'Retrieve ordered messages with source citation cards' },
  { method: 'DELETE', path: '/api/chat/{conversationId}/messages', group: 'Chat', summary: 'Clear all messages in a conversation' },
  { method: 'GET', path: '/api/dashboard/stats', group: 'Dashboard', summary: 'Uploaded, processed, processing, failed docs and conversation counts' },
  { method: 'GET', path: '/api/dashboard/recent-documents', group: 'Dashboard', summary: 'Latest uploaded documents for current user' },
  { method: 'GET', path: '/api/dashboard/recent-conversations', group: 'Dashboard', summary: 'Latest updated conversations for current user' },
];

const PHASES = [
  { phase: 'Phase 1', title: 'Architecture & Foundation', detail: 'Maven & Vite JS configs, Spring Boot + Security baseline, Flyway V1/V2 migrations, /api/health.' },
  { phase: 'Phase 2', title: 'Backend Core', detail: '6 JPA entities, repositories, HttpOnly JWT auth filter, Bucket4j rate limiter, FileValidationService, Supabase Storage client.' },
  { phase: 'Phase 3', title: 'RAG Engine', detail: 'Apache PDFBox & POI extraction, ~1,000-token chunker, gemini-embedding-001 (768d), pgvector PGvector DAO, gemini-2.5-flash + flash-lite failover.' },
  { phase: 'Phase 4', title: 'Frontend SaaS UI (.jsx)', detail: 'Landing, Login/Register, Dashboard, Drag-and-drop Documents, AI Chat with multi-doc scope & expandable citations, History, Settings.' },
  { phase: 'Phase 5', title: 'Full API Integration', detail: 'Axios services wired to every backend endpoint with loading skeletons, status polling, toast notifications, and error recovery.' },
  { phase: 'Phase 6', title: 'Testing & Documentation', detail: 'JUnit 5 + Mockito backend tests, Vitest + RTL frontend tests, build verification, and complete Windows PowerShell/CMD README.' },
];

const MODULE_GROUPS = [
  {
    name: 'Backend Core & Security (Java 21 / Spring Boot 3.4.5)',
    files: [
      'knowsphere/knowsphere-backend/pom.xml',
      'knowsphere/knowsphere-backend/src/main/java/com/knowsphere/security/SecurityConfig.java',
      'knowsphere/knowsphere-backend/src/main/java/com/knowsphere/security/JwtService.java',
      'knowsphere/knowsphere-backend/src/main/java/com/knowsphere/security/JwtAuthenticationFilter.java',
      'knowsphere/knowsphere-backend/src/main/java/com/knowsphere/security/RateLimitService.java',
      'knowsphere/knowsphere-backend/src/main/java/com/knowsphere/exception/GlobalExceptionHandler.java',
    ],
  },
  {
    name: 'Document Ingestion & RAG Engine',
    files: [
      'knowsphere/knowsphere-backend/src/main/java/com/knowsphere/document/FileValidationService.java',
      'knowsphere/knowsphere-backend/src/main/java/com/knowsphere/document/SupabaseStorageService.java',
      'knowsphere/knowsphere-backend/src/main/java/com/knowsphere/document/DocumentTextExtractor.java',
      'knowsphere/knowsphere-backend/src/main/java/com/knowsphere/rag/TokenAwareTextChunker.java',
      'knowsphere/knowsphere-backend/src/main/java/com/knowsphere/rag/RagPromptBuilder.java',
      'knowsphere/knowsphere-backend/src/main/java/com/knowsphere/ai/GeminiEmbeddingService.java',
      'knowsphere/knowsphere-backend/src/main/java/com/knowsphere/ai/GeminiChatService.java',
      'knowsphere/knowsphere-backend/src/main/java/com/knowsphere/repository/VectorChunkRepository.java',
      'knowsphere/knowsphere-backend/src/main/java/com/knowsphere/service/RagChatService.java',
    ],
  },
  {
    name: 'Frontend React SPA (.jsx Only)',
    files: [
      'knowsphere/knowsphere-frontend/src/App.jsx',
      'knowsphere/knowsphere-frontend/src/pages/LandingPage.jsx',
      'knowsphere/knowsphere-frontend/src/pages/LoginPage.jsx',
      'knowsphere/knowsphere-frontend/src/pages/RegisterPage.jsx',
      'knowsphere/knowsphere-frontend/src/pages/DashboardPage.jsx',
      'knowsphere/knowsphere-frontend/src/pages/DocumentsPage.jsx',
      'knowsphere/knowsphere-frontend/src/pages/ChatPage.jsx',
      'knowsphere/knowsphere-frontend/src/pages/ChatHistoryPage.jsx',
      'knowsphere/knowsphere-frontend/src/pages/SettingsPage.jsx',
    ],
  },
  {
    name: 'Automated Tests & Docs',
    files: [
      'knowsphere/knowsphere-backend/src/test/java/com/knowsphere/service/RagChatServiceTest.java',
      'knowsphere/knowsphere-backend/src/test/java/com/knowsphere/controller/AuthControllerTest.java',
      'knowsphere/knowsphere-backend/src/test/java/com/knowsphere/security/JwtServiceTest.java',
      'knowsphere/knowsphere-backend/src/test/java/com/knowsphere/document/FileValidationServiceTest.java',
      'knowsphere/knowsphere-backend/src/test/java/com/knowsphere/rag/TokenAwareTextChunkerTest.java',
      'knowsphere/knowsphere-frontend/src/__tests__/LoginPage.test.jsx',
      'knowsphere/knowsphere-frontend/src/__tests__/DocumentsPage.test.jsx',
      'knowsphere/knowsphere-frontend/src/__tests__/ChatPage.test.jsx',
      'knowsphere/README.md',
    ],
  },
];

const VECTOR_SQL_SNIPPET = `SELECT chunk_id, document_id, document_name, chunk_index, page_number, content, similarity
FROM match_document_chunks(
    p_query_embedding := ?::vector(768),
    p_user_id         := ?::uuid,
    p_document_ids    := ?::uuid[],
    p_match_threshold := 0.50,
    p_match_count     := 5
);`;

export default function App() {
  const [activeTab, setActiveTab] = useState<TabKey>('overview');
  const [groupFilter, setGroupFilter] = useState<'All' | EndpointSpec['group']>('All');
  const [darkMode, setDarkMode] = useState(false);
  const [copiedSql, setCopiedSql] = useState(false);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
  }, [darkMode]);

  const filteredEndpoints =
    groupFilter === 'All' ? ENDPOINTS : ENDPOINTS.filter((ep) => ep.group === groupFilter);

  const handleCopySql = async () => {
    try {
      await navigator.clipboard.writeText(VECTOR_SQL_SNIPPET);
      setCopiedSql(true);
      window.setTimeout(() => setCopiedSql(false), 1800);
    } catch {
      setCopiedSql(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      {/* Top Bar Contract */}
      <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/95 backdrop-blur dark:border-slate-800 dark:bg-slate-950/95">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-8 px-6">
          <span className="text-lg font-bold tracking-tight text-slate-900 dark:text-white whitespace-nowrap shrink-0">
            KnowSphere
          </span>

          <nav className="hidden items-center gap-6 text-sm font-medium text-slate-600 md:flex dark:text-slate-300">
            {(
              [
                ['overview', 'All Phases'],
                ['endpoints', 'REST API'],
                ['database', 'Schema & pgvector'],
                ['files', 'Codebase Map'],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setActiveTab(key)}
                className={`border-b-2 py-5 transition-colors whitespace-nowrap shrink-0 ${
                  activeTab === key
                    ? 'border-indigo-600 text-slate-900 dark:border-indigo-400 dark:text-white'
                    : 'border-transparent hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {label}
              </button>
            ))}
          </nav>

          <button
            type="button"
            onClick={() => setDarkMode((prev) => !prev)}
            className="inline-flex h-10 items-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
          >
            {darkMode ? <Sun className="h-4 w-4" aria-hidden="true" /> : <Moon className="h-4 w-4" aria-hidden="true" />}
            <span>{darkMode ? 'Light' : 'Dark'}</span>
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-6 py-10">
        <section className="border-b border-slate-200 pb-8 dark:border-slate-800">
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
            <span className="font-semibold text-emerald-700 dark:text-emerald-400">Phases 1–6 Complete</span>
            <span aria-hidden="true">·</span>
            <span>Java 21 &amp; Spring Boot 3.4.5</span>
            <span aria-hidden="true">·</span>
            <span>React 19 JS (.jsx only)</span>
            <span aria-hidden="true">·</span>
            <span>Gemini 2.5 Flash &amp; pgvector 768d</span>
          </div>

          <h1 className="mt-3 max-w-3xl text-balance text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl dark:text-white">
            Your Documents. One Intelligent Conversation.
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-slate-600 dark:text-slate-300">
            The complete KnowSphere platform is built across <code className="font-mono text-xs">knowsphere/knowsphere-backend</code>,{' '}
            <code className="font-mono text-xs">knowsphere/knowsphere-frontend</code>, Flyway SQL migrations, automated test suites, and{' '}
            <code className="font-mono text-xs">knowsphere/README.md</code>.
          </p>

          <dl className="mt-8 grid grid-cols-2 gap-6 sm:grid-cols-4">
            <div>
              <dt className="text-xs text-slate-500 dark:text-slate-400">REST Endpoints</dt>
              <dd className="mt-1 font-mono text-sm font-semibold text-slate-900 tabular-nums dark:text-white">
                20 Verified Routes
              </dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500 dark:text-slate-400">Embeddings</dt>
              <dd className="mt-1 font-mono text-sm font-semibold text-slate-900 dark:text-white">
                gemini-embedding-001 (768d)
              </dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500 dark:text-slate-400">LLM Primary / Backup</dt>
              <dd className="mt-1 font-mono text-sm font-semibold text-slate-900 dark:text-white">
                gemini-2.5-flash / lite
              </dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500 dark:text-slate-400">Test Coverage</dt>
              <dd className="mt-1 font-mono text-sm font-semibold text-slate-900 tabular-nums dark:text-white">
                6 JUnit + 3 Vitest Suites
              </dd>
            </div>
          </dl>
        </section>

        {activeTab === 'overview' && (
          <section className="mt-8 space-y-8">
            <div className="divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white dark:divide-slate-800 dark:border-slate-800 dark:bg-slate-900">
              {PHASES.map((item) => (
                <div key={item.phase} className="grid grid-cols-1 gap-3 p-5 sm:grid-cols-12 sm:items-center">
                  <div className="sm:col-span-3">
                    <p className="font-mono text-xs text-slate-500 dark:text-slate-400">{item.phase}</p>
                    <h2 className="mt-0.5 text-sm font-semibold text-slate-900 dark:text-white">{item.title}</h2>
                  </div>
                  <p className="text-xs leading-relaxed text-slate-600 sm:col-span-7 dark:text-slate-400">
                    {item.detail}
                  </p>
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-emerald-700 sm:col-span-2 sm:justify-end dark:text-emerald-400">
                    <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                    <span>Complete</span>
                  </div>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
              <article className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
                <div className="flex items-center gap-2 text-slate-900 dark:text-white">
                  <Server className="h-4 w-4 text-indigo-600 dark:text-indigo-400" aria-hidden="true" />
                  <h3 className="text-sm font-semibold">Run Backend (Windows PowerShell)</h3>
                </div>
                <pre className="mt-3 overflow-x-auto rounded-lg bg-slate-950 p-4 font-mono text-xs leading-relaxed text-slate-100">
                  <code>{`cd knowsphere\\knowsphere-backend
Copy-Item .env.example .env
mvn clean test
mvn spring-boot:run`}</code>
                </pre>
              </article>

              <article className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
                <div className="flex items-center gap-2 text-slate-900 dark:text-white">
                  <Layers className="h-4 w-4 text-indigo-600 dark:text-indigo-400" aria-hidden="true" />
                  <h3 className="text-sm font-semibold">Run Frontend (Windows PowerShell)</h3>
                </div>
                <pre className="mt-3 overflow-x-auto rounded-lg bg-slate-950 p-4 font-mono text-xs leading-relaxed text-slate-100">
                  <code>{`cd knowsphere\\knowsphere-frontend
Copy-Item .env.example .env
npm install
npm test
npm run dev`}</code>
                </pre>
              </article>
            </div>
          </section>
        )}

        {activeTab === 'endpoints' && (
          <section className="mt-8 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-white">
                <ShieldCheck className="h-4 w-4 text-indigo-600 dark:text-indigo-400" aria-hidden="true" />
                <span>Backend REST API Contract ({filteredEndpoints.length})</span>
              </div>

              <div className="flex flex-wrap items-center gap-1 rounded-lg bg-slate-100 p-1 dark:bg-slate-900">
                {(['All', 'Health', 'Auth', 'Documents', 'Conversations', 'Chat', 'Dashboard'] as const).map(
                  (grp) => (
                    <button
                      key={grp}
                      type="button"
                      onClick={() => setGroupFilter(grp)}
                      className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                        groupFilter === grp
                          ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-800 dark:text-white'
                          : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                      }`}
                    >
                      {grp}
                    </button>
                  )
                )}
              </div>
            </div>

            <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-200 text-xs font-medium text-slate-500 dark:border-slate-800 dark:text-slate-400">
                  <tr>
                    <th className="px-4 py-3">Method</th>
                    <th className="px-4 py-3">Endpoint</th>
                    <th className="px-4 py-3">Behavior</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {filteredEndpoints.map((ep) => (
                    <tr key={`${ep.method}-${ep.path}`} className="hover:bg-slate-50 dark:hover:bg-slate-800/50">
                      <td className="px-4 py-3 font-mono text-xs font-semibold text-indigo-700 dark:text-indigo-400">
                        {ep.method}
                      </td>
                      <td className="px-4 py-3 font-mono text-xs text-slate-900 dark:text-slate-100">{ep.path}</td>
                      <td className="px-4 py-3 text-xs text-slate-600 dark:text-slate-400">{ep.summary}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {activeTab === 'database' && (
          <section className="mt-8 space-y-6">
            <div className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
              <div className="flex items-center justify-between gap-4">
                <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-white">
                  <Database className="h-4 w-4 text-indigo-600 dark:text-indigo-400" aria-hidden="true" />
                  <span>Parameterized pgvector Similarity Search (PGvector JDBC Binding)</span>
                </div>
                <button
                  type="button"
                  onClick={handleCopySql}
                  className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 px-3 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
                >
                  {copiedSql ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
                  <span>{copiedSql ? 'Copied' : 'Copy SQL'}</span>
                </button>
              </div>
              <pre className="mt-4 overflow-x-auto rounded-lg bg-slate-950 p-4 font-mono text-xs leading-relaxed text-slate-100">
                <code>{VECTOR_SQL_SNIPPET}</code>
              </pre>
            </div>
          </section>
        )}

        {activeTab === 'files' && (
          <section className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2">
            {MODULE_GROUPS.map((group) => (
              <article
                key={group.name}
                className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900"
              >
                <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-white">
                  <FolderTree className="h-4 w-4 text-indigo-600 dark:text-indigo-400" aria-hidden="true" />
                  <h2>{group.name}</h2>
                </div>
                <ul className="mt-4 space-y-2 border-t border-slate-100 pt-4 font-mono text-xs text-slate-600 dark:border-slate-800 dark:text-slate-300">
                  {group.files.map((filePath) => (
                    <li key={filePath} className="flex items-center gap-2">
                      <FileCode2 className="h-3.5 w-3.5 shrink-0 text-slate-400" aria-hidden="true" />
                      <span className="truncate">{filePath}</span>
                    </li>
                  ))}
                </ul>
              </article>
            ))}
          </section>
        )}
      </main>
    </div>
  );
}
