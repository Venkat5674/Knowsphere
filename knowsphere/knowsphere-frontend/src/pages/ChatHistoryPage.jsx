import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, MessageSquare, Plus, Search, Trash2 } from 'lucide-react';
import { deleteConversation, listConversations } from '../services/conversationService.js';
import { useToast } from '../hooks/useToast.js';
import ConfirmModal from '../components/ConfirmModal.jsx';
import { formatTimestamp } from '../utils/formatters.js';

export default function ChatHistoryPage() {
  const { showToast } = useToast();
  const [conversations, setConversations] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadHistory = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await listConversations();
      setConversations(data);
    } catch (err) {
      setError(err?.message || 'Unable to load conversation history.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadHistory();
  }, [loadHistory]);

  const filtered = conversations.filter((conv) =>
    conv.title.toLowerCase().includes(search.trim().toLowerCase())
  );

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteConversation(deleteTarget.id);
      setConversations((prev) => prev.filter((item) => item.id !== deleteTarget.id));
      setDeleteTarget(null);
      window.dispatchEvent(new CustomEvent('knowsphere:conversations-updated'));
      showToast({ type: 'success', title: 'Conversation deleted', message: 'Removed from history.' });
    } catch (err) {
      showToast({ type: 'error', title: 'Delete failed', message: err?.message || 'Could not delete conversation.' });
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-[#0d0d0d] sm:text-2xl dark:text-white">
            Chat History
          </h1>
          <p className="mt-1 text-sm text-[#666666] dark:text-[#b4b4b4]">
            Revisit previous document conversations and their saved citations.
          </p>
        </div>

        <Link
          to="/chat"
          className="inline-flex h-10 items-center gap-2 rounded-full bg-[#0d0d0d] px-4 text-xs font-medium text-white transition-opacity hover:opacity-85 dark:bg-white dark:text-[#0d0d0d] whitespace-nowrap shrink-0"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>New Conversation</span>
        </Link>
      </div>

      <div className="relative max-w-md">
        <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#737373]" />
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search conversations..."
          className="h-10 w-full rounded-full border border-black/10 bg-[#f4f4f4] pr-4 pl-10 text-sm text-[#0d0d0d] outline-none transition-colors focus:border-black/25 focus:bg-white dark:border-white/10 dark:bg-[#2f2f2f] dark:text-white dark:focus:border-white/25"
        />
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-2xl border border-rose-500/30 bg-rose-500/10 px-5 py-4 text-sm text-rose-700 dark:text-rose-200"
        >
          {error}
        </div>
      )}

      {loading ? (
        <div className="space-y-3">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-16 animate-pulse rounded-2xl bg-[#f4f4f4] dark:bg-[#2a2a2a]" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-2xl border border-black/10 bg-[#f9f9f9] px-6 py-12 text-center dark:border-white/10 dark:bg-[#2a2a2a]">
          <MessageSquare className="mx-auto h-7 w-7 text-[#8e8e8e]" aria-hidden="true" />
          <p className="mt-3 text-sm font-semibold text-[#0d0d0d] dark:text-white">No conversations found</p>
          <p className="mt-1 text-xs text-[#666666] dark:text-[#b4b4b4]">
            Start a new AI Chat session to ask questions about your documents.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((conv) => (
            <div
              key={conv.id}
              className="flex flex-col gap-3 rounded-2xl border border-black/10 bg-white p-4 transition-colors hover:border-black/20 sm:flex-row sm:items-center sm:justify-between sm:px-5 dark:border-white/10 dark:bg-[#2a2a2a] dark:hover:border-white/20"
            >
              <Link to={`/chat/${conv.id}`} className="group min-w-0 flex-1">
                <p className="truncate text-sm font-semibold text-[#0d0d0d] group-hover:underline dark:text-white">
                  {conv.title}
                </p>
                <p className="mt-1 text-xs text-[#666666] tabular-nums dark:text-[#9a9a9a]">
                  {conv.messageCount} messages · Updated {formatTimestamp(conv.updatedAt)}
                </p>
              </Link>

              <div className="flex items-center justify-end gap-2 shrink-0">
                <Link
                  to={`/chat/${conv.id}`}
                  className="inline-flex h-8 items-center gap-1.5 rounded-full border border-black/15 px-3.5 text-xs font-medium text-[#0d0d0d] transition-colors hover:bg-black/[0.04] dark:border-white/15 dark:text-[#ececec] dark:hover:bg-white/[0.08]"
                >
                  <span>Continue</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
                <button
                  type="button"
                  onClick={() => setDeleteTarget(conv)}
                  aria-label={`Delete ${conv.title}`}
                  className="inline-flex h-8 items-center rounded-full border border-black/15 px-2.5 text-rose-600 transition-colors hover:bg-rose-500/10 dark:border-white/15 dark:text-rose-400"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete conversation?"
        description={
          deleteTarget
            ? `Permanently delete "${deleteTarget.title}" and all saved messages?`
            : ''
        }
        confirmLabel="Delete"
        busy={deleting}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}
