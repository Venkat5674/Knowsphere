import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  Check,
  Copy,
  Eraser,
  FileText,
  Plus,
  RotateCcw,
  Send,
  SlidersHorizontal,
  Trash2,
} from 'lucide-react';
import {
  createConversation,
  deleteConversation,
  listConversations,
} from '../services/conversationService.js';
import {
  clearChatMessages,
  getChatMessages,
  sendChatMessage,
} from '../services/chatService.js';
import { listDocuments } from '../services/documentService.js';
import { useToast } from '../hooks/useToast.js';
import MarkdownContent from '../components/MarkdownContent.jsx';
import SourceCitationCard from '../components/SourceCitationCard.jsx';
import ConfirmModal from '../components/ConfirmModal.jsx';
import { formatTimestamp } from '../utils/formatters.js';

export default function ChatPage() {
  const { conversationId } = useParams();
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [conversations, setConversations] = useState([]);
  const [activeConversationId, setActiveConversationId] = useState(conversationId || null);
  const [messages, setMessages] = useState([]);
  const [processedDocs, setProcessedDocs] = useState([]);

  // Empty array => search across ALL processed documents
  const [selectedDocIds, setSelectedDocIds] = useState([]);
  const [scopeOpen, setScopeOpen] = useState(false);

  const [question, setQuestion] = useState('');
  const [loadingInit, setLoadingInit] = useState(true);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [sending, setSending] = useState(false);
  const [copiedId, setCopiedId] = useState(null);

  const [deleteConvTarget, setDeleteConvTarget] = useState(null);
  const [clearModalOpen, setClearModalOpen] = useState(false);
  const [modalBusy, setModalBusy] = useState(false);

  const messagesEndRef = useRef(null);

  useEffect(() => {
    if (conversationId) {
      setActiveConversationId(conversationId);
    }
  }, [conversationId]);

  const loadWorkspaceData = useCallback(async () => {
    setLoadingInit(true);
    try {
      const [convList, docList] = await Promise.all([listConversations(), listDocuments()]);
      setConversations(convList);
      setProcessedDocs(docList.filter((doc) => doc.status === 'COMPLETED'));

      if (conversationId) {
        setActiveConversationId(conversationId);
      } else if (convList.length > 0) {
        setActiveConversationId(convList[0].id);
      } else {
        setActiveConversationId(null);
        setMessages([]);
      }
    } catch (err) {
      showToast({
        type: 'error',
        title: 'Failed to load chat workspace',
        message: err?.message || 'Unable to load conversations or documents.',
      });
    } finally {
      setLoadingInit(false);
    }
  }, [conversationId, showToast]);

  useEffect(() => {
    loadWorkspaceData();
  }, [loadWorkspaceData]);

  const loadMessagesForConversation = useCallback(
    async (convId) => {
      if (!convId) {
        setMessages([]);
        return;
      }
      setLoadingMessages(true);
      try {
        const history = await getChatMessages(convId);
        setMessages(history);
      } catch (err) {
        showToast({
          type: 'error',
          title: 'Could not load messages',
          message: err?.message || 'Unable to retrieve conversation messages.',
        });
      } finally {
        setLoadingMessages(false);
      }
    },
    [showToast]
  );

  useEffect(() => {
    if (activeConversationId) {
      loadMessagesForConversation(activeConversationId);
    } else {
      setMessages([]);
    }
  }, [activeConversationId, loadMessagesForConversation]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, sending]);

  const handleNewConversation = async () => {
    try {
      const created = await createConversation('New Conversation');
      setConversations((prev) => [created, ...prev]);
      setActiveConversationId(created.id);
      setMessages([]);
      navigate(`/chat/${created.id}`);
    } catch (err) {
      showToast({
        type: 'error',
        title: 'Could not create conversation',
        message: err?.message || 'Please try again.',
      });
    }
  };

  const toggleDocumentSelection = (docId) => {
    setSelectedDocIds((prev) =>
      prev.includes(docId) ? prev.filter((id) => id !== docId) : [...prev, docId]
    );
  };

  const scopeSummary = useMemo(() => {
    if (processedDocs.length === 0) {
      return 'No processed documents yet';
    }
    if (selectedDocIds.length === 0) {
      return `All processed documents (${processedDocs.length})`;
    }
    if (selectedDocIds.length === 1) {
      const match = processedDocs.find((d) => d.id === selectedDocIds[0]);
      return match ? match.originalFilename : '1 document selected';
    }
    return `${selectedDocIds.length} documents selected`;
  }, [processedDocs, selectedDocIds]);

  const submitQuestion = async (promptText) => {
    const trimmed = promptText.trim();
    if (!trimmed || sending) {
      return;
    }

    setSending(true);
    let targetConvId = activeConversationId;

    try {
      if (!targetConvId) {
        const created = await createConversation('New Conversation');
        targetConvId = created.id;
        setConversations((prev) => [created, ...prev]);
        setActiveConversationId(created.id);
        navigate(`/chat/${created.id}`, { replace: true });
      }

      const optimisticUserMsg = {
        id: `temp-user-${Date.now()}`,
        role: 'USER',
        content: trimmed,
        sources: [],
        createdAt: new Date().toISOString(),
      };
      setMessages((prev) => [...prev, optimisticUserMsg]);
      setQuestion('');

      const result = await sendChatMessage(targetConvId, {
        question: trimmed,
        documentIds: selectedDocIds,
      });

      const assistantMsg = {
        id: result.messageId,
        role: 'ASSISTANT',
        content: result.answer,
        sources: result.sources || [],
        createdAt: result.createdAt,
      };
      setMessages((prev) => [...prev, assistantMsg]);

      setConversations((prev) =>
        prev.map((conv) =>
          conv.id === targetConvId
            ? {
                ...conv,
                title: result.conversationTitle || conv.title,
                messageCount: (conv.messageCount || 0) + 2,
                updatedAt: result.createdAt,
              }
            : conv
        )
      );
    } catch (err) {
      showToast({
        type: 'error',
        title: 'AI request failed',
        message: err?.message || 'Unable to generate an answer right now.',
      });
      if (targetConvId) {
        await loadMessagesForConversation(targetConvId);
      }
    } finally {
      setSending(false);
    }
  };

  const handleKeyDown = (event) => {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      submitQuestion(question);
    }
  };

  const handleCopyAnswer = async (messageId, text) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(messageId);
      window.setTimeout(() => setCopiedId(null), 1600);
    } catch {
      showToast({ type: 'error', title: 'Copy failed', message: 'Clipboard access was denied.' });
    }
  };

  const handleRegenerate = () => {
    const lastUserMessage = [...messages].reverse().find((msg) => msg.role === 'USER');
    if (lastUserMessage) {
      submitQuestion(lastUserMessage.content);
    }
  };

  const handleConfirmDeleteConversation = async () => {
    if (!deleteConvTarget) return;
    setModalBusy(true);
    try {
      await deleteConversation(deleteConvTarget.id);
      const remaining = conversations.filter((c) => c.id !== deleteConvTarget.id);
      setConversations(remaining);
      if (activeConversationId === deleteConvTarget.id) {
        const nextId = remaining[0]?.id || null;
        setActiveConversationId(nextId);
        navigate(nextId ? `/chat/${nextId}` : '/chat', { replace: true });
      }
      setDeleteConvTarget(null);
      showToast({ type: 'success', title: 'Conversation deleted', message: 'Chat history removed.' });
    } catch (err) {
      showToast({ type: 'error', title: 'Delete failed', message: err?.message || 'Could not delete conversation.' });
    } finally {
      setModalBusy(false);
    }
  };

  const handleConfirmClearMessages = async () => {
    if (!activeConversationId) return;
    setModalBusy(true);
    try {
      await clearChatMessages(activeConversationId);
      setMessages([]);
      setConversations((prev) =>
        prev.map((c) =>
          c.id === activeConversationId ? { ...c, title: 'New Conversation', messageCount: 0 } : c
        )
      );
      setClearModalOpen(false);
      showToast({ type: 'success', title: 'Conversation cleared', message: 'All messages were removed.' });
    } catch (err) {
      showToast({ type: 'error', title: 'Clear failed', message: err?.message || 'Could not clear messages.' });
    } finally {
      setModalBusy(false);
    }
  };

  return (
    <div className="mx-auto flex h-[calc(100vh-7rem)] max-w-7xl overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
      {/* Left Conversation History Sidebar */}
      <aside className="hidden w-72 shrink-0 flex-col border-r border-slate-200 bg-slate-50/70 md:flex dark:border-slate-800 dark:bg-slate-950/60">
        <div className="border-b border-slate-200 p-3 dark:border-slate-800">
          <button
            type="button"
            onClick={handleNewConversation}
            className="flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-indigo-600 px-3 text-xs font-medium text-white transition-colors hover:bg-indigo-700"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>New Conversation</span>
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-2">
          {loadingInit ? (
            <div className="space-y-2 p-2">
              {[0, 1, 2].map((i) => (
                <div key={i} className="h-11 animate-pulse rounded-lg bg-slate-200/70 dark:bg-slate-800" />
              ))}
            </div>
          ) : conversations.length === 0 ? (
            <p className="px-3 py-6 text-center text-xs text-slate-500 dark:text-slate-400">
              No conversations yet. Ask a question to start one.
            </p>
          ) : (
            <ul className="space-y-1">
              {conversations.map((conv) => {
                const isActive = conv.id === activeConversationId;
                return (
                  <li key={conv.id} className="group flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => {
                        setActiveConversationId(conv.id);
                        navigate(`/chat/${conv.id}`);
                      }}
                      className={`min-w-0 flex-1 rounded-lg px-3 py-2.5 text-left transition-colors ${
                        isActive
                          ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-800 dark:text-white'
                          : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800/60'
                      }`}
                    >
                      <p className="truncate text-xs font-medium">{conv.title}</p>
                      <p className="mt-0.5 text-[11px] text-slate-400 tabular-nums">
                        {conv.messageCount} messages
                      </p>
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteConvTarget(conv)}
                      aria-label={`Delete conversation ${conv.title}`}
                      className="rounded-md p-2 text-slate-400 opacity-0 transition-opacity hover:bg-rose-50 hover:text-rose-600 group-hover:opacity-100 focus:opacity-100 dark:hover:bg-rose-950/50"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </aside>

      {/* Main Chat Viewport */}
      <section className="flex min-w-0 flex-1 flex-col">
        {/* Chat Toolbar: Document Scope Selector & Clear Action */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-5 py-3 dark:border-slate-800">
          <div className="relative">
            <button
              type="button"
              onClick={() => setScopeOpen((prev) => !prev)}
              className="inline-flex h-9 items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              <SlidersHorizontal className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-400" aria-hidden="true" />
              <span className="max-w-xs truncate">Scope: {scopeSummary}</span>
            </button>

            {scopeOpen && (
              <div className="absolute left-0 z-30 mt-2 w-80 rounded-xl border border-slate-200 bg-white p-4 shadow-lg dark:border-slate-700 dark:bg-slate-900">
                <div className="flex items-center justify-between border-b border-slate-100 pb-2.5 dark:border-slate-800">
                  <span className="text-xs font-semibold text-slate-900 dark:text-white">
                    Document Retrieval Scope
                  </span>
                  <button
                    type="button"
                    onClick={() => setSelectedDocIds([])}
                    className="text-xs font-medium text-indigo-600 hover:underline dark:text-indigo-400"
                  >
                    Select All
                  </button>
                </div>

                {processedDocs.length === 0 ? (
                  <p className="py-4 text-xs text-slate-500 dark:text-slate-400">
                    No completed documents yet.{' '}
                    <Link to="/documents" className="font-medium text-indigo-600 underline">
                      Upload documents
                    </Link>
                    .
                  </p>
                ) : (
                  <div className="mt-3 max-h-56 space-y-2 overflow-y-auto">
                    <label className="flex cursor-pointer items-center gap-2.5 rounded-md px-2 py-1.5 text-xs hover:bg-slate-50 dark:hover:bg-slate-800">
                      <input
                        type="checkbox"
                        checked={selectedDocIds.length === 0}
                        onChange={() => setSelectedDocIds([])}
                        className="h-4 w-4 rounded border-slate-300 text-indigo-600"
                      />
                      <span className="font-medium text-slate-800 dark:text-slate-200">
                        All processed documents ({processedDocs.length})
                      </span>
                    </label>

                    {processedDocs.map((doc) => (
                      <label
                        key={doc.id}
                        className="flex cursor-pointer items-center gap-2.5 rounded-md px-2 py-1.5 text-xs hover:bg-slate-50 dark:hover:bg-slate-800"
                      >
                        <input
                          type="checkbox"
                          checked={selectedDocIds.includes(doc.id)}
                          onChange={() => toggleDocumentSelection(doc.id)}
                          className="h-4 w-4 rounded border-slate-300 text-indigo-600"
                        />
                        <FileText className="h-3.5 w-3.5 shrink-0 text-slate-400" aria-hidden="true" />
                        <span className="truncate text-slate-700 dark:text-slate-300">
                          {doc.originalFilename}
                        </span>
                      </label>
                    ))}
                  </div>
                )}

                <div className="mt-3 flex justify-end border-t border-slate-100 pt-2.5 dark:border-slate-800">
                  <button
                    type="button"
                    onClick={() => setScopeOpen(false)}
                    className="rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-medium text-white dark:bg-indigo-600"
                  >
                    Done
                  </button>
                </div>
              </div>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleNewConversation}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 px-3 text-xs font-medium text-slate-700 hover:bg-slate-50 md:hidden dark:border-slate-700 dark:text-slate-200"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>New</span>
            </button>

            {activeConversationId && messages.length > 0 && (
              <button
                type="button"
                onClick={() => setClearModalOpen(true)}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 px-3 text-xs font-medium text-slate-600 transition-colors hover:bg-slate-50 hover:text-slate-900 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
              >
                <Eraser className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Clear Chat</span>
              </button>
            )}
          </div>
        </div>

        {/* Messages Thread */}
        <div className="flex-1 overflow-y-auto px-5 py-6">
          {loadingMessages ? (
            <div className="mx-auto max-w-3xl space-y-4">
              {[0, 1].map((i) => (
                <div key={i} className="h-24 animate-pulse rounded-xl bg-slate-100 dark:bg-slate-800" />
              ))}
            </div>
          ) : messages.length === 0 ? (
            <div className="mx-auto flex h-full max-w-xl flex-col items-center justify-center text-center">
              <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
                Ask anything about your uploaded documents
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                KnowSphere embeds your question, searches matching passages in Supabase pgvector, and
                synthesizes a grounded Gemini answer with expandable document citations.
              </p>
              {processedDocs.length === 0 && (
                <Link
                  to="/documents"
                  className="mt-5 inline-flex h-10 items-center rounded-lg bg-indigo-600 px-4 text-xs font-medium text-white hover:bg-indigo-700"
                >
                  Upload your first document
                </Link>
              )}
            </div>
          ) : (
            <div className="mx-auto max-w-3xl space-y-6">
              {messages.map((msg, idx) => {
                const isUser = msg.role === 'USER';
                const isLastAssistant = !isUser && idx === messages.length - 1;

                return (
                  <article
                    key={msg.id}
                    className={`flex flex-col ${isUser ? 'items-end' : 'items-start'}`}
                  >
                    <div
                      className={`max-w-[90%] rounded-xl px-4 py-3.5 ${
                        isUser
                          ? 'bg-indigo-600 text-sm text-white'
                          : 'w-full border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900'
                      }`}
                    >
                      {isUser ? (
                        <p className="whitespace-pre-wrap leading-relaxed">{msg.content}</p>
                      ) : (
                        <div>
                          <MarkdownContent content={msg.content} />

                          {/* Expandable Real Source Citations */}
                          {msg.sources && msg.sources.length > 0 && (
                            <div className="mt-4 border-t border-slate-100 pt-3.5 dark:border-slate-800">
                              <p className="mb-2 text-xs font-semibold text-slate-600 dark:text-slate-400">
                                Sources ({msg.sources.length})
                              </p>
                              <div className="space-y-2">
                                {msg.sources.map((src, sIdx) => (
                                  <SourceCitationCard
                                    key={`${src.chunkId}-${sIdx}`}
                                    source={src}
                                    index={sIdx}
                                  />
                                ))}
                              </div>
                            </div>
                          )}

                          {/* Assistant Action Bar */}
                          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-2.5 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
                            <span className="tabular-nums">{formatTimestamp(msg.createdAt)}</span>
                            <div className="flex items-center gap-3">
                              <button
                                type="button"
                                onClick={() => handleCopyAnswer(msg.id, msg.content)}
                                className="inline-flex items-center gap-1 hover:text-slate-900 dark:hover:text-white"
                              >
                                {copiedId === msg.id ? (
                                  <Check className="h-3.5 w-3.5 text-emerald-600" />
                                ) : (
                                  <Copy className="h-3.5 w-3.5" />
                                )}
                                <span>{copiedId === msg.id ? 'Copied' : 'Copy'}</span>
                              </button>

                              {isLastAssistant && (
                                <button
                                  type="button"
                                  disabled={sending}
                                  onClick={handleRegenerate}
                                  className="inline-flex items-center gap-1 hover:text-slate-900 disabled:opacity-50 dark:hover:text-white"
                                >
                                  <RotateCcw className="h-3.5 w-3.5" />
                                  <span>Regenerate</span>
                                </button>
                              )}
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  </article>
                );
              })}

              {sending && (
                <div
                  role="status"
                  aria-live="polite"
                  className="max-w-xl rounded-xl border border-slate-200 bg-slate-50 px-4 py-3.5 text-xs text-slate-600 dark:border-slate-800 dark:bg-slate-800/60 dark:text-slate-300"
                >
                  Retrieving relevant document chunks and generating a grounded Gemini response...
                </div>
              )}

              <div ref={messagesEndRef} />
            </div>
          )}
        </div>

        {/* Message Composer */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            submitQuestion(question);
          }}
          className="border-t border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900"
        >
          <div className="mx-auto flex max-w-3xl items-end gap-3">
            <textarea
              rows={2}
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              onKeyDown={handleKeyDown}
              disabled={sending}
              placeholder="Ask a question about your documents... (Enter to send, Shift+Enter for new line)"
              aria-label="Ask a question about your documents"
              className="max-h-36 min-h-11 flex-1 resize-y rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-indigo-600 focus:bg-white dark:border-slate-700 dark:bg-slate-950 dark:text-white dark:focus:border-indigo-400"
            />
            <button
              type="submit"
              disabled={sending || !question.trim()}
              aria-label="Send message"
              className="inline-flex h-11 items-center gap-2 rounded-xl bg-indigo-600 px-4 text-xs font-medium text-white transition-colors hover:bg-indigo-700 disabled:opacity-50 whitespace-nowrap shrink-0"
            >
              <Send className="h-4 w-4" aria-hidden="true" />
              <span>Send</span>
            </button>
          </div>
        </form>
      </section>

      <ConfirmModal
        open={Boolean(deleteConvTarget)}
        title="Delete conversation?"
        description={
          deleteConvTarget
            ? `Permanently delete "${deleteConvTarget.title}" and all of its messages and citations?`
            : ''
        }
        confirmLabel="Delete conversation"
        busy={modalBusy}
        onCancel={() => setDeleteConvTarget(null)}
        onConfirm={handleConfirmDeleteConversation}
      />

      <ConfirmModal
        open={clearModalOpen}
        title="Clear conversation messages?"
        description="This removes all messages in the current conversation while keeping the conversation open."
        confirmLabel="Clear messages"
        busy={modalBusy}
        onCancel={() => setClearModalOpen(false)}
        onConfirm={handleConfirmClearMessages}
      />
    </div>
  );
}
