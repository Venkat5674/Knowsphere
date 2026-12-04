import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { MessageSquare, RefreshCw, Upload } from 'lucide-react';
import { useAuth } from '../hooks/useAuth.js';
import {
  fetchDashboardStats,
  fetchRecentConversations,
  fetchRecentDocuments,
} from '../services/dashboardService.js';
import DocumentStatusLabel from '../components/DocumentStatusLabel.jsx';
import { formatBytes, formatTimestamp } from '../utils/formatters.js';

export default function DashboardPage() {
  const { user } = useAuth();
  const [stats, setStats] = useState(null);
  const [recentDocuments, setRecentDocuments] = useState([]);
  const [recentConversations, setRecentConversations] = useState([]);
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

  return (
    <div className="mx-auto max-w-6xl space-y-8">
      {/* Header & Primary Actions */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Welcome back, {user?.fullName?.split(' ')[0] || 'there'}
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Manage your indexed documents and continue grounded AI conversations.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Link
            to="/documents"
            className="inline-flex h-10 items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 text-xs font-medium text-slate-800 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
          >
            <Upload className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Upload Document</span>
          </Link>
          <Link
            to="/chat"
            className="inline-flex h-10 items-center gap-2 rounded-lg bg-indigo-600 px-4 text-xs font-medium text-white transition-colors hover:bg-indigo-700 whitespace-nowrap shrink-0"
          >
            <MessageSquare className="h-3.5 w-3.5" aria-hidden="true" />
            <span>New AI Chat</span>
          </Link>
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="flex items-center justify-between gap-4 rounded-xl border border-rose-200 bg-rose-50 px-5 py-4 text-sm text-rose-800 dark:border-rose-900/60 dark:bg-rose-950/50 dark:text-rose-200"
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

      {/* KPI Metrics Strip */}
      <dl className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {[
          { label: 'Total Documents Uploaded', value: stats?.totalDocuments ?? 0 },
          { label: 'Processed & Indexed Documents', value: stats?.processedDocuments ?? 0 },
          { label: 'Total Conversations', value: stats?.totalConversations ?? 0 },
        ].map((metric) => (
          <div
            key={metric.label}
            className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900"
          >
            <dt className="text-xs font-medium text-slate-500 dark:text-slate-400">{metric.label}</dt>
            <dd className="mt-2 font-mono text-2xl font-bold text-slate-900 tabular-nums dark:text-white">
              {loading ? '—' : metric.value}
            </dd>
          </div>
        ))}
      </dl>

      {/* Two-Column Recent Activity */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Recent Documents */}
        <section className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between border-b border-slate-100 pb-4 dark:border-slate-800">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-white">Recent Documents</h2>
            <Link to="/documents" className="text-xs font-medium text-indigo-600 hover:underline dark:text-indigo-400">
              View all
            </Link>
          </div>

          {loading ? (
            <div className="mt-4 space-y-3">
              {[0, 1, 2].map((i) => (
                <div key={i} className="h-12 animate-pulse rounded-lg bg-slate-100 dark:bg-slate-800" />
              ))}
            </div>
          ) : recentDocuments.length === 0 ? (
            <div className="py-10 text-center">
              <p className="text-sm text-slate-600 dark:text-slate-400">No documents uploaded yet.</p>
              <Link
                to="/documents"
                className="mt-3 inline-flex h-9 items-center rounded-lg bg-slate-900 px-3.5 text-xs font-medium text-white hover:bg-slate-800 dark:bg-indigo-600"
              >
                Upload your first PDF or DOCX
              </Link>
            </div>
          ) : (
            <ul className="divide-y divide-slate-100 dark:divide-slate-800">
              {recentDocuments.map((doc) => (
                <li key={doc.id} className="flex items-center justify-between gap-4 py-3.5">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-slate-900 dark:text-slate-100">
                      {doc.originalFilename}
                    </p>
                    <p className="mt-0.5 text-xs text-slate-500 tabular-nums dark:text-slate-400">
                      {doc.fileType} · {formatBytes(doc.fileSize)} · {doc.totalChunks} chunks
                    </p>
                  </div>
                  <DocumentStatusLabel status={doc.status} />
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* Recent Conversations */}
        <section className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between border-b border-slate-100 pb-4 dark:border-slate-800">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-white">Recent Conversations</h2>
            <Link to="/history" className="text-xs font-medium text-indigo-600 hover:underline dark:text-indigo-400">
              View history
            </Link>
          </div>

          {loading ? (
            <div className="mt-4 space-y-3">
              {[0, 1, 2].map((i) => (
                <div key={i} className="h-12 animate-pulse rounded-lg bg-slate-100 dark:bg-slate-800" />
              ))}
            </div>
          ) : recentConversations.length === 0 ? (
            <div className="py-10 text-center">
              <p className="text-sm text-slate-600 dark:text-slate-400">No conversations started yet.</p>
              <Link
                to="/chat"
                className="mt-3 inline-flex h-9 items-center rounded-lg bg-indigo-600 px-3.5 text-xs font-medium text-white hover:bg-indigo-700"
              >
                Start a conversation
              </Link>
            </div>
          ) : (
            <ul className="divide-y divide-slate-100 dark:divide-slate-800">
              {recentConversations.map((conv) => (
                <li key={conv.id} className="py-3.5">
                  <Link
                    to={`/chat/${conv.id}`}
                    className="flex items-center justify-between gap-4 rounded-md transition-colors hover:text-indigo-600 dark:hover:text-indigo-400"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-slate-900 dark:text-slate-100">
                        {conv.title}
                      </p>
                      <p className="mt-0.5 text-xs text-slate-500 tabular-nums dark:text-slate-400">
                        {conv.messageCount} messages · Updated {formatTimestamp(conv.updatedAt)}
                      </p>
                    </div>
                    <span className="shrink-0 text-xs font-medium text-indigo-600 dark:text-indigo-400">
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
