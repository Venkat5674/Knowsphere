import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowUp,
  Check,
  ChevronDown,
  Copy,
  Eraser,
  FileText,
  History,
  MessageSquare,
  Plus,
  RotateCcw,
  SlidersHorizontal,
  Sparkles,
  SquarePen,
  Trash2,
  X,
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

const STARTER_PROMPTS = [
  'Summarize key takeaways across my documents',
  'Extract important dates & action items',
  'Compare main findings and differences',
];

export default function ChatPage() {
  const { conversationId } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [conversations, setConversations] = useState([]);
  const [activeConversationId, setActiveConversationId] = useState(conversationId || null);
  const [messages, setMessages] = useState([]);
  const [processedDocs, setProcessedDocs] = useState([]);

  // Empty array => search across ALL processed documents
  const [selectedDocIds, setSelectedDocIds] = useState([]);
  const [scopeOpen, setScopeOpen] = useState(false);
  const [chatsDrawerOpen, setChatsDrawerOpen] = useState(false);

  const [question, setQuestion] = useState('');
  const [loadingInit, setLoadingInit] = useState(true);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [sending, setSending] = useState(false);
  const [typingState, setTypingState] = useState(null);
  const [copiedId, setCopiedId] = useState(null);

  const [deleteConvTarget, setDeleteConvTarget] = useState(null);
  const [clearModalOpen, setClearModalOpen] = useState(false);
  const [modalBusy, setModalBusy] = useState(false);

  const messagesEndRef = useRef(null);
  const scopeContainerRef = useRef(null);
  const consumedInitialPromptRef = useRef(false);

  useEffect(() => {
    setTypingState(null);
    if (conversationId) {
      setActiveConversationId(conversationId);
    } else {
      setActiveConversationId(null);
      setMessages([]);
    }
  }, [conversationId]);

  useEffect(() => {
    if (!scopeOpen) return undefined;
    const handlePointerDown = (event) => {
      if (scopeContainerRef.current && !scopeContainerRef.current.contains(event.target)) {
        setScopeOpen(false);
      }
    };
    const handleKey = (event) => {
      if (event.key === 'Escape') {
        setScopeOpen(false);
      }
    };
    document.addEventListener('mousedown', handlePointerDown);
    window.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      window.removeEventListener('keydown', handleKey);
    };
  }, [scopeOpen]);

  useEffect(() => {
    if (!chatsDrawerOpen) return undefined;
    const handleKey = (event) => {
      if (event.key === 'Escape') {
        setChatsDrawerOpen(false);
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [chatsDrawerOpen]);

  const loadWorkspaceData = useCallback(async () => {
    setLoadingInit(true);
    try {
      const [convList, docList] = await Promise.all([listConversations(), listDocuments()]);
      setConversations(convList);
      setProcessedDocs(docList.filter((doc) => doc.status === 'COMPLETED'));

      if (conversationId) {
        setActiveConversationId(conversationId);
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
    messagesEndRef.current?.scrollIntoView({ behavior: typingState ? 'auto' : 'smooth' });
  }, [messages, sending, typingState]);

  useEffect(() => {
    if (!typingState) return undefined;
    const total = typingState.fullText.length;
    if (typingState.visibleLength >= total) {
      setTypingState(null);
      return undefined;
    }

    const timer = window.setTimeout(() => {
      setTypingState((prev) => {
        if (!prev) return null;
        const text = prev.fullText;
        // Calm, readable ChatGPT-like streaming (~75-150 chars/s depending on answer length)
        const step = Math.min(4, Math.max(2, Math.floor(text.length / 450)));
        const nextLen = Math.min(text.length, prev.visibleLength + step);
        return { ...prev, visibleLength: nextLen };
      });
    }, 26);

    return () => window.clearTimeout(timer);
  }, [typingState]);

  const handleNewConversation = async () => {
    try {
      const created = await createConversation('New Conversation');
      setConversations((prev) => [created, ...prev]);
      setActiveConversationId(created.id);
      setMessages([]);
      setChatsDrawerOpen(false);
      window.dispatchEvent(new CustomEvent('knowsphere:conversations-updated'));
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
      return 'No documents';
    }
    if (selectedDocIds.length === 0) {
      return `All documents (${processedDocs.length})`;
    }
    if (selectedDocIds.length === 1) {
      const match = processedDocs.find((d) => d.id === selectedDocIds[0]);
      return match ? match.originalFilename : '1 document';
    }
    return `${selectedDocIds.length} documents`;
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
      setTypingState({
        messageId: assistantMsg.id,
        fullText: assistantMsg.content || '',
        visibleLength: 0,
      });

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
      window.dispatchEvent(new CustomEvent('knowsphere:conversations-updated'));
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

  useEffect(() => {
    const initialQuestion = location.state?.initialQuestion;
    if (!loadingInit && initialQuestion && !consumedInitialPromptRef.current) {
      consumedInitialPromptRef.current = true;
      submitQuestion(initialQuestion);
    }
  });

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
      window.dispatchEvent(new CustomEvent('knowsphere:conversations-updated'));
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
      setTypingState(null);
      setMessages([]);
      setConversations((prev) =>
        prev.map((c) =>
          c.id === activeConversationId ? { ...c, title: 'New Conversation', messageCount: 0 } : c
        )
      );
      setClearModalOpen(false);
      window.dispatchEvent(new CustomEvent('knowsphere:conversations-updated'));
      showToast({ type: 'success', title: 'Conversation cleared', message: 'All messages were removed.' });
    } catch (err) {
      showToast({ type: 'error', title: 'Clear failed', message: err?.message || 'Could not clear messages.' });
    } finally {
      setModalBusy(false);
    }
  };

  const renderComposer = (centered = false) => (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        submitQuestion(question);
      }}
      className={centered ? 'w-full max-w-[46rem]' : 'mx-auto w-full max-w-[48rem]'}
    >
      <div className="rounded-[26px] border border-black/10 bg-[#f4f4f4] px-4 pt-3 pb-2.5 shadow-xs transition-colors focus-within:border-black/20 dark:border-white/10 dark:bg-[#2f2f2f] dark:focus-within:border-white/25">
        <textarea
          rows={centered ? 2 : 1}
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          onKeyDown={handleKeyDown}
          disabled={sending}
          placeholder="Ask anything about your documents..."
          aria-label="Ask a question about your documents"
          className="max-h-40 min-h-10 w-full resize-none bg-transparent text-[15px] leading-relaxed text-[#0d0d0d] outline-none placeholder:text-[#737373] dark:text-[#ececec] dark:placeholder:text-[#9a9a9a]"
        />

        <div className="mt-2 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => setScopeOpen((prev) => !prev)}
            className="inline-flex h-8 max-w-[14rem] items-center gap-1.5 rounded-full border border-black/10 bg-white px-3 text-xs font-medium text-[#444444] transition-colors hover:bg-black/[0.04] dark:border-white/10 dark:bg-[#212121] dark:text-[#d4d4d4] dark:hover:bg-white/[0.08]"
          >
            <SlidersHorizontal className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span className="truncate">{scopeSummary}</span>
          </button>

          <button
            type="submit"
            disabled={sending || !question.trim()}
            aria-label="Send message"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#0d0d0d] text-white transition-opacity hover:opacity-85 disabled:opacity-25 dark:bg-white dark:text-[#0d0d0d]"
          >
            <ArrowUp className="h-4 w-4 stroke-[2.25]" aria-hidden="true" />
          </button>
        </div>
      </div>

      {!centered && (
        <p className="mt-2 text-center text-[11px] text-[#737373] dark:text-[#9a9a9a]">
          KnowSphere answers strictly from your uploaded documents. Verify cited passages.
        </p>
      )}
    </form>
  );

  const isEmptyState = !loadingMessages && messages.length === 0;

  return (
    <div className="relative flex h-[calc(100dvh-3.5rem)] flex-col bg-white dark:bg-[#212121]">
      {/* ChatGPT-style Minimal Top Toolbar */}
      <div className="flex h-12 shrink-0 items-center justify-between gap-2 px-3 sm:px-5">
        {/* Top-left Model / Document Scope Dropdown Pill */}
        <div className="relative min-w-0" ref={scopeContainerRef}>
          <button
            type="button"
            onClick={() => setScopeOpen((prev) => !prev)}
            className="inline-flex h-9 max-w-full items-center gap-1.5 rounded-xl px-2.5 text-sm font-semibold text-[#0d0d0d] transition-colors hover:bg-black/[0.05] dark:text-[#ececec] dark:hover:bg-white/[0.07]"
          >
            <span className="truncate">KnowSphere RAG</span>
            <span className="hidden text-xs font-normal text-[#737373] sm:inline dark:text-[#9a9a9a]">
              · {scopeSummary}
            </span>
            <ChevronDown className="h-3.5 w-3.5 shrink-0 text-[#737373] dark:text-[#9a9a9a]" aria-hidden="true" />
          </button>

          {scopeOpen && (
            <div className="absolute left-0 z-40 mt-1.5 w-[min(22rem,calc(100vw-2rem))] rounded-2xl border border-black/10 bg-white p-4 shadow-xl dark:border-white/10 dark:bg-[#2f2f2f]">
              <div className="flex items-center justify-between border-b border-black/[0.08] pb-2.5 dark:border-white/10">
                <span className="text-xs font-semibold text-[#0d0d0d] dark:text-white">
                  Document Retrieval Scope
                </span>
                <button
                  type="button"
                  onClick={() => setSelectedDocIds([])}
                  className="text-xs font-medium text-[#0d0d0d] underline dark:text-[#ececec]"
                >
                  Select All
                </button>
              </div>

              {processedDocs.length === 0 ? (
                <p className="py-4 text-xs text-[#666666] dark:text-[#b4b4b4]">
                  No completed documents yet.{' '}
                  <Link to="/documents" className="font-semibold text-[#0d0d0d] underline dark:text-white">
                    Upload documents
                  </Link>
                  .
                </p>
              ) : (
                <div className="mt-3 max-h-56 space-y-1 overflow-y-auto">
                  <label className="flex cursor-pointer items-center gap-2.5 rounded-lg px-2 py-1.5 text-xs hover:bg-black/[0.04] dark:hover:bg-white/[0.06]">
                    <input
                      type="checkbox"
                      checked={selectedDocIds.length === 0}
                      onChange={() => setSelectedDocIds([])}
                      className="h-4 w-4 rounded border-black/20 accent-[#0d0d0d] dark:accent-white"
                    />
                    <span className="font-medium text-[#0d0d0d] dark:text-[#ececec]">
                      All processed documents ({processedDocs.length})
                    </span>
                  </label>

                  {processedDocs.map((doc) => (
                    <label
                      key={doc.id}
                      className="flex cursor-pointer items-center gap-2.5 rounded-lg px-2 py-1.5 text-xs hover:bg-black/[0.04] dark:hover:bg-white/[0.06]"
                    >
                      <input
                        type="checkbox"
                        checked={selectedDocIds.includes(doc.id)}
                        onChange={() => toggleDocumentSelection(doc.id)}
                        className="h-4 w-4 rounded border-black/20 accent-[#0d0d0d] dark:accent-white"
                      />
                      <FileText className="h-3.5 w-3.5 shrink-0 text-[#737373]" aria-hidden="true" />
                      <span className="truncate text-[#333333] dark:text-[#d4d4d4]">
                        {doc.originalFilename}
                      </span>
                    </label>
                  ))}
                </div>
              )}

              <div className="mt-3 flex justify-end border-t border-black/[0.08] pt-2.5 dark:border-white/10">
                <button
                  type="button"
                  onClick={() => setScopeOpen(false)}
                  className="rounded-full bg-[#0d0d0d] px-4 py-1.5 text-xs font-medium text-white transition-opacity hover:opacity-85 dark:bg-white dark:text-[#0d0d0d]"
                >
                  Done
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Top-right Chat Actions */}
        <div className="flex shrink-0 items-center gap-1.5">
          <button
            type="button"
            onClick={() => setChatsDrawerOpen(true)}
            aria-label="Open conversations list"
            className="inline-flex h-8 items-center gap-1.5 rounded-full border border-black/10 px-3 text-xs font-medium text-[#333333] transition-colors hover:bg-black/[0.05] dark:border-white/15 dark:text-[#d4d4d4] dark:hover:bg-white/[0.08]"
          >
            <History className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Chats ({conversations.length})</span>
          </button>

          <button
            type="button"
            onClick={handleNewConversation}
            aria-label="New conversation"
            title="New conversation"
            className="flex h-8 w-8 items-center justify-center rounded-full border border-black/10 text-[#333333] transition-colors hover:bg-black/[0.05] dark:border-white/15 dark:text-[#d4d4d4] dark:hover:bg-white/[0.08]"
          >
            <SquarePen className="h-3.5 w-3.5" aria-hidden="true" />
          </button>

          {activeConversationId && messages.length > 0 && (
            <button
              type="button"
              onClick={() => setClearModalOpen(true)}
              aria-label="Clear chat"
              title="Clear chat"
              className="inline-flex h-8 items-center gap-1.5 rounded-full border border-black/10 px-3 text-xs font-medium text-[#555555] transition-colors hover:bg-black/[0.05] hover:text-[#0d0d0d] dark:border-white/15 dark:text-[#b4b4b4] dark:hover:bg-white/[0.08] dark:hover:text-white"
            >
              <Eraser className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Clear</span>
            </button>
          )}
        </div>
      </div>

      {/* Main Content Area (single stable tree so composer never unmounts) */}
      <div className={`flex min-h-0 flex-1 flex-col ${isEmptyState ? 'justify-center pb-10' : ''}`}>
        <div className={isEmptyState ? 'px-4 pb-5 text-center' : 'flex-1 overflow-y-auto px-4 py-4 sm:px-6'}>
          {loadingMessages ? (
            <div className="mx-auto max-w-[48rem] space-y-6 py-4">
              {[0, 1].map((i) => (
                <div key={i} className="h-20 animate-pulse rounded-2xl bg-[#f4f4f4] dark:bg-[#2f2f2f]" />
              ))}
            </div>
          ) : messages.length === 0 ? (
            <div className="mx-auto max-w-xl">
              <h1 className="text-2xl font-semibold tracking-tight text-[#0d0d0d] sm:text-[28px] dark:text-[#ececec]">
                What can I help with?
              </h1>
              <p className="mt-2 text-xs text-[#666666] sm:text-sm dark:text-[#9a9a9a]">
                Ask questions grounded in your uploaded PDF and DOCX documents.
              </p>
            </div>
          ) : (
            <div className="mx-auto max-w-[48rem] space-y-7 pb-6">
              {messages.map((msg, idx) => {
                const isUser = msg.role === 'USER';
                const isLastAssistant = !isUser && idx === messages.length - 1;
                const isTyping = !isUser && typingState?.messageId === msg.id;
                const displayedContent = isTyping
                  ? typingState.fullText.slice(0, typingState.visibleLength)
                  : msg.content;

                if (isUser) {
                  return (
                    <article key={msg.id} className="flex justify-end">
                      <div className="max-w-[85%] rounded-3xl bg-[#f4f4f4] px-5 py-3 text-[15px] leading-relaxed text-[#0d0d0d] sm:max-w-[75%] dark:bg-[#2f2f2f] dark:text-[#ececec]">
                        <p className="whitespace-pre-wrap">{msg.content}</p>
                      </div>
                    </article>
                  );
                }

                return (
                  <article key={msg.id} className="flex items-start gap-3.5 sm:gap-4">
                    <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-black/10 bg-white text-[#0d0d0d] dark:border-white/15 dark:bg-[#2f2f2f] dark:text-white">
                      <Sparkles className={`h-3.5 w-3.5 ${isTyping ? 'animate-pulse' : ''}`} aria-hidden="true" />
                    </span>

                    <div className="min-w-0 flex-1">
                      <MarkdownContent content={displayedContent} />
                      {isTyping && (
                        <span
                          aria-label="AI is typing"
                          className="mt-1.5 inline-block h-3 w-3 animate-pulse rounded-full bg-[#0d0d0d] dark:bg-[#ececec]"
                        />
                      )}

                      {/* Expandable Real Source Citations (shown after typing completes) */}
                      {!isTyping && msg.sources && msg.sources.length > 0 && (
                        <div className="mt-5 space-y-2 border-t border-black/[0.06] pt-3.5 dark:border-white/[0.08]">
                          <p className="text-xs font-semibold text-[#666666] dark:text-[#9a9a9a]">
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

                      {/* ChatGPT Minimal Icon Action Row */}
                      {!isTyping && (
                        <div className="mt-3 flex items-center gap-1 text-xs text-[#666666] dark:text-[#9a9a9a]">
                          <button
                            type="button"
                            onClick={() => handleCopyAnswer(msg.id, msg.content)}
                            className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1 transition-colors hover:bg-black/[0.05] hover:text-[#0d0d0d] dark:hover:bg-white/[0.08] dark:hover:text-white"
                          >
                            {copiedId === msg.id ? (
                              <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                            ) : (
                              <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                            )}
                            <span>{copiedId === msg.id ? 'Copied' : 'Copy'}</span>
                          </button>

                          {isLastAssistant && (
                            <button
                              type="button"
                              disabled={sending}
                              onClick={handleRegenerate}
                              className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1 transition-colors hover:bg-black/[0.05] hover:text-[#0d0d0d] disabled:opacity-50 dark:hover:bg-white/[0.08] dark:hover:text-white"
                            >
                              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>Regenerate</span>
                            </button>
                          )}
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
                  className="flex items-start gap-3.5 sm:gap-4"
                >
                  <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-black/10 bg-white text-[#0d0d0d] dark:border-white/15 dark:bg-[#2f2f2f] dark:text-white">
                    <Sparkles className="h-3.5 w-3.5 animate-pulse" aria-hidden="true" />
                  </span>
                  <div className="flex-1 space-y-2.5 pt-1">
                    <p className="text-sm text-[#555555] dark:text-[#b4b4b4]">
                      Searching documents and generating response...
                    </p>
                    <div className="h-3 w-3/4 animate-pulse rounded-full bg-[#f4f4f4] dark:bg-[#2f2f2f]" />
                    <div className="h-3 w-1/2 animate-pulse rounded-full bg-[#f4f4f4] dark:bg-[#2f2f2f]" />
                  </div>
                </div>
              )}

              <div ref={messagesEndRef} />
            </div>
          )}
        </div>

        {/* Always-mounted Composer Pill */}
        <div
          className={
            isEmptyState
              ? 'flex flex-col items-center px-4'
              : 'shrink-0 bg-gradient-to-t from-white via-white to-white/0 px-4 pt-2 pb-3 sm:px-6 dark:from-[#212121] dark:via-[#212121] dark:to-[#212121]/0'
          }
        >
          {renderComposer(isEmptyState)}

          {isEmptyState && (
            processedDocs.length === 0 ? (
              <div className="mt-5">
                <Link
                  to="/documents"
                  className="inline-flex h-9 items-center gap-2 rounded-full border border-black/15 px-4 text-xs font-medium text-[#0d0d0d] transition-colors hover:bg-black/[0.04] dark:border-white/15 dark:text-[#ececec] dark:hover:bg-white/[0.08]"
                >
                  Upload your first document
                </Link>
              </div>
            ) : (
              <div className="mt-5 flex max-w-[46rem] flex-wrap items-center justify-center gap-2">
                {STARTER_PROMPTS.map((starter) => (
                  <button
                    key={starter}
                    type="button"
                    onClick={() => submitQuestion(starter)}
                    className="rounded-full border border-black/10 bg-white px-3.5 py-2 text-xs text-[#444444] transition-colors hover:bg-[#f4f4f4] hover:text-[#0d0d0d] dark:border-white/10 dark:bg-[#212121] dark:text-[#b4b4b4] dark:hover:bg-[#2f2f2f] dark:hover:text-white"
                  >
                    {starter}
                  </button>
                ))}
              </div>
            )
          )}
        </div>
      </div>

      {/* Slide-over Conversations Drawer */}
      {chatsDrawerOpen && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <div
            className="fixed inset-0 bg-black/50 backdrop-blur-xs"
            onClick={() => setChatsDrawerOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative z-10 flex h-full w-80 max-w-[88vw] flex-col border-l border-black/10 bg-[#f9f9f9] shadow-2xl dark:border-white/10 dark:bg-[#171717]">
            <div className="flex h-14 items-center justify-between border-b border-black/[0.06] px-4 dark:border-white/[0.08]">
              <span className="text-sm font-semibold text-[#0d0d0d] dark:text-white">
                Conversations
              </span>
              <button
                type="button"
                onClick={() => setChatsDrawerOpen(false)}
                aria-label="Close conversations drawer"
                className="flex h-8 w-8 items-center justify-center rounded-lg text-[#555555] hover:bg-black/[0.06] dark:text-[#b4b4b4] dark:hover:bg-white/[0.08]"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <div className="p-3">
              <button
                type="button"
                onClick={handleNewConversation}
                className="flex h-10 w-full items-center justify-center gap-2 rounded-full bg-[#0d0d0d] px-4 text-xs font-medium text-white transition-opacity hover:opacity-85 dark:bg-white dark:text-[#0d0d0d]"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                <span>New chat</span>
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-2.5 pb-4">
              {loadingInit ? (
                <div className="space-y-2 p-1">
                  {[0, 1, 2].map((i) => (
                    <div key={i} className="h-11 animate-pulse rounded-lg bg-black/5 dark:bg-white/5" />
                  ))}
                </div>
              ) : conversations.length === 0 ? (
                <div className="px-3 py-10 text-center">
                  <MessageSquare className="mx-auto h-6 w-6 text-[#999999]" aria-hidden="true" />
                  <p className="mt-2 text-xs text-[#666666] dark:text-[#9a9a9a]">
                    No conversations yet.
                  </p>
                </div>
              ) : (
                <ul className="space-y-0.5">
                  {conversations.map((conv) => {
                    const isActive = conv.id === activeConversationId;
                    return (
                      <li key={conv.id} className="group flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => {
                            setActiveConversationId(conv.id);
                            navigate(`/chat/${conv.id}`);
                            setChatsDrawerOpen(false);
                          }}
                          className={`min-w-0 flex-1 rounded-lg px-3 py-2.5 text-left transition-colors ${
                            isActive
                              ? 'bg-black/[0.07] font-medium text-[#0d0d0d] dark:bg-white/[0.1] dark:text-white'
                              : 'text-[#444444] hover:bg-black/[0.04] dark:text-[#b4b4b4] dark:hover:bg-white/[0.06]'
                          }`}
                        >
                          <p className="truncate text-xs font-medium">{conv.title}</p>
                          <p className="mt-0.5 text-[11px] text-[#737373] tabular-nums dark:text-[#8e8e8e]">
                            {conv.messageCount} messages
                          </p>
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteConvTarget(conv)}
                          aria-label={`Delete conversation ${conv.title}`}
                          className="rounded-lg p-2 text-[#737373] transition-colors hover:bg-rose-500/10 hover:text-rose-600 dark:hover:text-rose-400"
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
        </div>
      )}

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
