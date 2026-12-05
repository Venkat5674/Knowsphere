import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowUp,
  CheckCircle2,
  FileText,
  MessageSquare,
  RefreshCw,
  Sparkles,
  Upload,
} from 'lucide-react';
import { useAuth } from '../hooks/useAuth.js';
import {
  fetchDashboardStats,
  fetchRecentConversations,
  fetchRecentDocuments,
} from '../services/dashboardService.js';
import DocumentStatusLabel from '../components/DocumentStatusLabel.jsx';
import { formatBytes, formatTimestamp } from '../utils/formatters.js';

const STARTER_PROMPTS = [
  'Summarize key takeaways across my documents',
  'List important dates and action items',
  'Compare main findings and differences',
];

export default function DashboardPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [stats, setStats] = useState(null);
  const [recentDocuments, setRecentDocuments] = useState([]);
  const [recentConversations, setRecentConversations] = useState([]);
  const [quickPrompt, setQuickPrompt] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [statsData, docsData, convsData] = await Promise.all([
        fetchDashboardStats(),
        fetchRecentDocuments(5),
        fetchRecentConversations(5),
      ]);
      setStats(statsData);
      setRecentDocuments(docsData);
      setRecentConversations(convsData);
    } catch (err) {
      setError(err?.message || 'Unable to load dashboard metrics.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const startNewChat = (text) => {
    const trimmed = (text || '').trim();
    if (!trimmed) {
      navigate('/chat');
      return;
    }
    navigate('/chat', { state: { initialQuestion: trimmed } });
  };

  const handleKeyDown = (event) => {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      startNewChat(quickPrompt);
    }
  };

  const firstName = user?.fullName?.split(' ')[0] || 'there';

  const metrics = [
    {
      label: 'Total Documents',
      value: stats?.totalDocuments ?? 0,
      icon: FileText,
    },
    {
      label: 'Indexed & Ready',
      value: stats?.processedDocuments ?? 0,
      icon: CheckCircle2,
    },
    {
      label: 'Conversations',
      value: stats?.totalConversations ?? 0,
      icon: MessageSquare,
    },
  ];

  return (
    <div className="mx-auto max-w-5xl space-y-8">
      {/* Center of Attraction: New AI Chat Stage */}
      <section className="flex flex-col items-center rounded-3xl border border-black/10 bg-[#f9f9f9] px-4 py-10 text-center sm:px-8 sm:py-12 dark:border-white/10 dark:bg-[#2a2a2a]">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-black/10 bg-white px-3 py-1 text-xs font-medium text-[#444444] dark:border-white/10 dark:bg-[#212121] dark:text-[#d4d4d4]">
          <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
          New AI Chat
        </span>

        <h1 className="mt-4 text-2xl font-semibold tracking-tight text-[#0d0d0d] sm:text-3xl dark:text-white">
          What can I help with, {firstName}?
        </h1>
        <p className="mt-1.5 max-w-lg text-xs text-[#666666] sm:text-sm dark:text-[#b4b4b4]">
          Ask a question across your indexed documents to start a new cited conversation.
        </p>

        {/* Centered ChatGPT Prompt Composer */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            startNewChat(quickPrompt);
          }}
          className="mt-6 w-full max-w-2xl text-left"
        >
          <div className="rounded-[26px] border border-black/10 bg-white px-4 pt-3 pb-2.5 shadow-xs transition-colors focus-within:border-black/25 dark:border-white/10 dark:bg-[#212121] dark:focus-within:border-white/25">
            <textarea
              rows={2}
              value={quickPrompt}
              onChange={(e) => setQuickPrompt(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Ask anything about your documents..."
              aria-label="Start a new AI chat from home"
              className="max-h-32 min-h-11 w-full resize-none bg-transparent text-[15px] leading-relaxed text-[#0d0d0d] outline-none placeholder:text-[#737373] dark:text-[#ececec] dark:placeholder:text-[#9a9a9a]"
            />

            <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Link
                  to="/documents"
                  className="inline-flex h-8 items-center gap-1.5 rounded-full border border-black/10 bg-[#f9f9f9] px-3 text-xs font-medium text-[#444444] transition-colors hover:bg-black/[0.04] dark:border-white/10 dark:bg-[#2a2a2a] dark:text-[#d4d4d4] dark:hover:bg-white/[0.08]"
                >
                  <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Upload doc</span>
                </Link>
                <Link
                  to="/chat"
                  className="inline-flex h-8 items-center rounded-full px-2.5 text-xs font-medium text-[#555555] transition-colors hover:bg-black/[0.04] hover:text-[#0d0d0d] dark:text-[#b4b4b4] dark:hover:bg-white/[0.08] dark:hover:text-white"
                >
                  Full chat view
                </Link>
              </div>

              <button
                type="submit"
                disabled={!quickPrompt.trim()}
                aria-label="Send new chat prompt"
                className="flex h-8 w-8 items-center justify-center rounded-full bg-[#0d0d0d] text-white transition-opacity hover:opacity-85 disabled:opacity-25 dark:bg-white dark:text-[#0d0d0d]"
              >
                <ArrowUp className="h-4 w-4 stroke-[2.25]" aria-hidden="true" />
              </button>
            </div>
          </div>
        </form>

        {/* Quick Starter Chips */}
        <div className="mt-4 flex max-w-2xl flex-wrap items-center justify-center gap-2">
          {STARTER_PROMPTS.map((starter) => (
            <button
              key={starter}
              type="button"
              onClick={() => startNewChat(starter)}
              className="rounded-full border border-black/10 bg-white px-3.5 py-1.5 text-xs text-[#444444] transition-colors hover:bg-black/[0.04] hover:text-[#0d0d0d] dark:border-white/10 dark:bg-[#212121] dark:text-[#b4b4b4] dark:hover:bg-white/[0.08] dark:hover:text-white"
            >
              {starter}
            </button>
          ))}
        </div>
      </section>

      {error && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-rose-500/30 bg-rose-500/10 px-5 py-4 text-sm text-rose-700 dark:text-rose-200"
        >
          <span>{error}</span>
          <button
            type="button"
            onClick={loadDashboard}
            className="inline-flex items-center gap-1.5 text-xs font-semibold underline"
          >
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            Retry
          </button>
        </div>
      )}

      {/* Compact KPI Metrics Strip */}
      <dl className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {metrics.map(({ label, value, icon: Icon }) => (
          <div
            key={label}
            className="flex items-center justify-between rounded-2xl border border-black/10 bg-white px-5 py-4 dark:border-white/10 dark:bg-[#2a2a2a]"
          >
            <div>
              <dt className="text-xs font-medium text-[#666666] dark:text-[#b4b4b4]">{label}</dt>
              <dd className="mt-1 font-mono text-2xl font-semibold text-[#0d0d0d] tabular-nums dark:text-white">
                {loading ? '—' : value}
              </dd>
            </div>
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#f4f4f4] text-[#0d0d0d] dark:bg-[#212121] dark:text-[#ececec]">
              <Icon className="h-4 w-4" aria-hidden="true" />
            </span>
          </div>
        ))}
      </dl>

      {/* Recent Activity */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <section className="rounded-2xl border border-black/10 bg-white p-5 sm:p-6 dark:border-white/10 dark:bg-[#2a2a2a]">
          <div className="flex items-center justify-between border-b border-black/[0.06] pb-3.5 dark:border-white/[0.08]">
            <h2 className="text-sm font-semibold text-[#0d0d0d] dark:text-white">Recent Documents</h2>
            <Link to="/documents" className="text-xs font-medium text-[#555555] hover:underline dark:text-[#b4b4b4]">
              View all
            </Link>
          </div>

          {loading ? (
            <div className="mt-4 space-y-3">
              {[0, 1, 2].map((i) => (
                <div key={i} className="h-12 animate-pulse rounded-xl bg-[#f4f4f4] dark:bg-[#212121]" />
              ))}
            </div>
          ) : recentDocuments.length === 0 ? (
            <div className="py-10 text-center">
              <p className="text-sm text-[#666666] dark:text-[#b4b4b4]">No documents uploaded yet.</p>
              <Link
                to="/documents"
                className="mt-3 inline-flex h-9 items-center rounded-full bg-[#0d0d0d] px-4 text-xs font-medium text-white dark:bg-white dark:text-[#0d0d0d]"
              >
                Upload your first PDF or DOCX
              </Link>
            </div>
          ) : (
            <ul className="divide-y divide-black/[0.06] dark:divide-white/[0.08]">
              {recentDocuments.map((doc) => (
                <li key={doc.id} className="flex items-center justify-between gap-3 py-3.5">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-[#0d0d0d] dark:text-[#ececec]">
                      {doc.originalFilename}
                    </p>
                    <p className="mt-0.5 text-xs text-[#666666] tabular-nums dark:text-[#9a9a9a]">
                      {doc.fileType} · {formatBytes(doc.fileSize)} · {doc.totalChunks} chunks
                    </p>
                  </div>
                  <DocumentStatusLabel status={doc.status} />
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="rounded-2xl border border-black/10 bg-white p-5 sm:p-6 dark:border-white/10 dark:bg-[#2a2a2a]">
          <div className="flex items-center justify-between border-b border-black/[0.06] pb-3.5 dark:border-white/[0.08]">
            <h2 className="text-sm font-semibold text-[#0d0d0d] dark:text-white">Recent Conversations</h2>
            <Link to="/history" className="text-xs font-medium text-[#555555] hover:underline dark:text-[#b4b4b4]">
              View history
            </Link>
          </div>

          {loading ? (
            <div className="mt-4 space-y-3">
              {[0, 1, 2].map((i) => (
                <div key={i} className="h-12 animate-pulse rounded-xl bg-[#f4f4f4] dark:bg-[#212121]" />
              ))}
            </div>
          ) : recentConversations.length === 0 ? (
            <div className="py-10 text-center">
              <p className="text-sm text-[#666666] dark:text-[#b4b4b4]">No conversations started yet.</p>
              <Link
                to="/chat"
                className="mt-3 inline-flex h-9 items-center rounded-full bg-[#0d0d0d] px-4 text-xs font-medium text-white dark:bg-white dark:text-[#0d0d0d]"
              >
                Start a conversation
              </Link>
            </div>
          ) : (
            <ul className="divide-y divide-black/[0.06] dark:divide-white/[0.08]">
              {recentConversations.map((conv) => (
                <li key={conv.id} className="py-2">
                  <Link
                    to={`/chat/${conv.id}`}
                    className="flex items-center justify-between gap-3 rounded-xl p-2 transition-colors hover:bg-black/[0.03] dark:hover:bg-white/[0.05]"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-[#0d0d0d] dark:text-[#ececec]">
                        {conv.title}
                      </p>
                      <p className="mt-0.5 text-xs text-[#666666] tabular-nums dark:text-[#9a9a9a]">
                        {conv.messageCount} messages · Updated {formatTimestamp(conv.updatedAt)}
                      </p>
                    </div>
                    <span className="shrink-0 rounded-full bg-[#f4f4f4] px-3 py-1 text-xs font-medium text-[#0d0d0d] dark:bg-[#212121] dark:text-[#ececec]">
                      Open
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
