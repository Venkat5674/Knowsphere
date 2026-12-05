import { useCallback, useEffect, useRef, useState } from 'react';
import { FileUp, RefreshCw, RotateCcw, Search, Trash2 } from 'lucide-react';
import {
  deleteDocument,
  listDocuments,
  retryDocument,
  uploadDocument,
} from '../services/documentService.js';
import { useToast } from '../hooks/useToast.js';
import DocumentStatusLabel from '../components/DocumentStatusLabel.jsx';
import ConfirmModal from '../components/ConfirmModal.jsx';
import { formatBytes, formatTimestamp } from '../utils/formatters.js';

const ACCEPTED_EXTENSIONS = ['.pdf', '.docx'];

export default function DocumentsPage() {
  const { showToast } = useToast();
  const fileInputRef = useRef(null);

  const [documents, setDocuments] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [dragActive, setDragActive] = useState(false);
  const [uploadingFile, setUploadingFile] = useState(null);
  const [uploadProgress, setUploadProgress] = useState(0);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [retryingId, setRetryingId] = useState(null);

  const fetchDocs = useCallback(async (query = '') => {
    setError('');
    try {
      const data = await listDocuments(query);
      setDocuments(data);
    } catch (err) {
      setError(err?.message || 'Unable to load your documents.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      fetchDocs(searchQuery);
    }, 200);
    return () => window.clearTimeout(timer);
  }, [fetchDocs, searchQuery]);

  useEffect(() => {
    const hasPending = documents.some(
      (doc) => doc.status === 'UPLOADING' || doc.status === 'UPLOADED' || doc.status === 'PROCESSING'
    );
    if (!hasPending) {
      return undefined;
    }
    const interval = window.setInterval(() => {
      fetchDocs(searchQuery);
    }, 4000);
    return () => window.clearInterval(interval);
  }, [documents, fetchDocs, searchQuery]);

  const handleFileUpload = async (file) => {
    if (!file) return;
    const lowerName = file.name.toLowerCase();
    const isSupported = ACCEPTED_EXTENSIONS.some((ext) => lowerName.endsWith(ext));
    if (!isSupported) {
      showToast({
        type: 'error',
        title: 'Unsupported file format',
        message: 'Only PDF and DOCX documents are supported.',
      });
      return;
    }

    setUploadingFile(file.name);
    setUploadProgress(0);
    try {
      await uploadDocument(file, setUploadProgress);
      showToast({
        type: 'success',
        title: 'Document uploaded',
        message: `${file.name} is being extracted and embedded into pgvector.`,
      });
      await fetchDocs(searchQuery);
    } catch (err) {
      showToast({
        type: 'error',
        title: 'Upload failed',
        message: err?.message || 'Could not upload document.',
      });
    } finally {
      setUploadingFile(null);
      setUploadProgress(0);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const handleDrop = (event) => {
    event.preventDefault();
    setDragActive(false);
    const dropped = event.dataTransfer.files?.[0];
    if (dropped) {
      handleFileUpload(dropped);
    }
  };

  const handleRetry = async (docId) => {
    setRetryingId(docId);
    try {
      await retryDocument(docId);
      showToast({ type: 'success', title: 'Reprocessing started', message: 'Document queued for processing.' });
      await fetchDocs(searchQuery);
    } catch (err) {
      showToast({ type: 'error', title: 'Retry failed', message: err?.message || 'Unable to retry processing.' });
    } finally {
      setRetryingId(null);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteDocument(deleteTarget.id);
      setDocuments((prev) => prev.filter((item) => item.id !== deleteTarget.id));
      showToast({
        type: 'success',
        title: 'Document deleted',
        message: `${deleteTarget.originalFilename} and its embeddings were removed.`,
      });
      setDeleteTarget(null);
    } catch (err) {
      showToast({ type: 'error', title: 'Delete failed', message: err?.message || 'Could not delete document.' });
    } finally {
      setDeleting(false);
    }
  };

  const completedCount = documents.filter((d) => d.status === 'COMPLETED').length;

  return (
    <div className="mx-auto max-w-5xl space-y-6 sm:space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-[#0d0d0d] sm:text-2xl dark:text-white">
            My Documents
          </h1>
          <p className="mt-1 text-sm text-[#666666] dark:text-[#b4b4b4]">
            Upload PDF or DOCX documents to index them for grounded RAG chat.
          </p>
        </div>

        <button
          type="button"
          onClick={() => fetchDocs(searchQuery)}
          className="inline-flex h-9 items-center gap-2 rounded-full border border-black/15 bg-white px-4 text-xs font-medium text-[#0d0d0d] transition-colors hover:bg-black/[0.04] dark:border-white/15 dark:bg-[#2a2a2a] dark:text-[#ececec] dark:hover:bg-white/[0.08] whitespace-nowrap shrink-0"
        >
          <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Refresh</span>
        </button>
      </div>

      {/* Drag-and-Drop Uploader */}
      <section
        onDragOver={(e) => {
          e.preventDefault();
          setDragActive(true);
        }}
        onDragLeave={() => setDragActive(false)}
        onDrop={handleDrop}
        className={`rounded-2xl border-2 border-dashed p-6 text-center transition-colors sm:p-8 ${
          dragActive
            ? 'border-[#0d0d0d] bg-[#f4f4f4] dark:border-white dark:bg-[#2f2f2f]'
            : 'border-black/15 bg-[#f9f9f9] hover:border-black/30 dark:border-white/15 dark:bg-[#2a2a2a] dark:hover:border-white/30'
        }`}
      >
        <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-white text-[#0d0d0d] ring-1 ring-black/10 dark:bg-[#212121] dark:text-white dark:ring-white/15">
          <FileUp className="h-5 w-5" aria-hidden="true" />
        </div>
        <p className="mt-3.5 text-sm font-semibold text-[#0d0d0d] dark:text-white">
          Drag and drop a PDF or DOCX file here
        </p>
        <p className="mt-1 text-xs text-[#666666] dark:text-[#b4b4b4]">
          Supported formats: PDF and DOCX up to 20 MB. Stored securely in Supabase Storage.
        </p>

        <input
          ref={fileInputRef}
          type="file"
          accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
          className="hidden"
          onChange={(e) => handleFileUpload(e.target.files?.[0])}
          aria-label="Choose PDF or DOCX file"
        />

        <div className="mt-4">
          <button
            type="button"
            disabled={Boolean(uploadingFile)}
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex h-10 items-center gap-2 rounded-full bg-[#0d0d0d] px-5 text-xs font-medium text-white transition-opacity hover:opacity-85 disabled:opacity-50 dark:bg-white dark:text-[#0d0d0d] whitespace-nowrap shrink-0"
          >
            <span>{uploadingFile ? 'Uploading...' : 'Select File'}</span>
          </button>
        </div>

        {uploadingFile && (
          <div className="mx-auto mt-5 max-w-md text-left">
            <div className="flex items-center justify-between text-xs text-[#444444] dark:text-[#d4d4d4]">
              <span className="truncate font-medium">{uploadingFile}</span>
              <span className="font-mono font-semibold tabular-nums">{uploadProgress}%</span>
            </div>
            <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-black/10 dark:bg-white/15">
              <div
                className="h-full rounded-full bg-[#0d0d0d] transition-all duration-150 dark:bg-white"
                style={{ width: `${uploadProgress}%` }}
              />
            </div>
          </div>
        )}
      </section>

      {/* Search & Summary Bar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full sm:max-w-md">
          <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#737373]" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search documents by filename..."
            className="h-10 w-full rounded-full border border-black/10 bg-[#f4f4f4] pr-4 pl-10 text-sm text-[#0d0d0d] outline-none transition-colors focus:border-black/25 focus:bg-white dark:border-white/10 dark:bg-[#2f2f2f] dark:text-white dark:focus:border-white/25"
          />
        </div>
        {!loading && documents.length > 0 && (
          <p className="text-xs font-medium text-[#666666] tabular-nums dark:text-[#9a9a9a]">
            {documents.length} total · {completedCount} ready for chat
          </p>
        )}
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-2xl border border-rose-500/30 bg-rose-500/10 px-5 py-4 text-sm text-rose-700 dark:text-rose-200"
        >
          {error}
        </div>
      )}

      {/* Documents List */}
      {loading ? (
        <div className="space-y-3">
          {[0, 1, 2].map((row) => (
            <div key={row} className="h-20 animate-pulse rounded-2xl bg-[#f4f4f4] dark:bg-[#2a2a2a]" />
          ))}
        </div>
      ) : documents.length === 0 ? (
        <div className="rounded-2xl border border-black/10 bg-[#f9f9f9] px-6 py-12 text-center dark:border-white/10 dark:bg-[#2a2a2a]">
          <p className="text-sm font-semibold text-[#0d0d0d] dark:text-white">No documents found</p>
          <p className="mt-1 text-xs text-[#666666] dark:text-[#b4b4b4]">
            {searchQuery
              ? 'Try clearing your search query.'
              : 'Upload a PDF or DOCX document above to build your searchable knowledge base.'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3">
          {documents.map((doc) => (
            <article
              key={doc.id}
              className="rounded-2xl border border-black/10 bg-white p-4 transition-colors hover:border-black/20 sm:p-5 dark:border-white/10 dark:bg-[#2a2a2a] dark:hover:border-white/20"
            >
              <div className="flex flex-col gap-3.5 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex min-w-0 flex-1 items-start gap-3">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#f4f4f4] font-mono text-[11px] font-semibold text-[#444444] uppercase dark:bg-[#212121] dark:text-[#d4d4d4]">
                    {doc.fileType || 'DOC'}
                  </span>
                  <div className="min-w-0 flex-1">
                    <h2 className="truncate text-sm font-semibold text-[#0d0d0d] dark:text-white">
                      {doc.originalFilename}
                    </h2>
                    <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#666666] tabular-nums dark:text-[#9a9a9a]">
                      <span>{doc.fileType}</span>
                      <span aria-hidden="true">·</span>
                      <span>{formatBytes(doc.fileSize)}</span>
                      <span aria-hidden="true">·</span>
                      <span>{doc.totalChunks} chunks</span>
                      <span aria-hidden="true">·</span>
                      <span>Uploaded {formatTimestamp(doc.createdAt)}</span>
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 sm:justify-end sm:shrink-0">
                  <DocumentStatusLabel status={doc.status} />

                  <div className="flex items-center gap-2">
                    {doc.status === 'FAILED' && (
                      <button
                        type="button"
                        disabled={retryingId === doc.id}
                        onClick={() => handleRetry(doc.id)}
                        className="inline-flex h-8 items-center gap-1.5 rounded-full border border-black/15 px-3 text-xs font-medium text-[#0d0d0d] transition-colors hover:bg-black/[0.04] disabled:opacity-60 dark:border-white/15 dark:text-[#ececec] dark:hover:bg-white/[0.08] whitespace-nowrap shrink-0"
                      >
                        <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{retryingId === doc.id ? 'Retrying...' : 'Retry'}</span>
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => setDeleteTarget(doc)}
                      aria-label={`Delete ${doc.originalFilename}`}
                      className="inline-flex h-8 items-center gap-1.5 rounded-full border border-black/15 px-3 text-xs font-medium text-rose-600 transition-colors hover:bg-rose-500/10 dark:border-white/15 dark:text-rose-400 whitespace-nowrap shrink-0"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Delete</span>
                    </button>
                  </div>
                </div>
              </div>

              {doc.status === 'FAILED' && doc.processingError && (
                <p className="mt-3 rounded-xl bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-700 dark:text-rose-200">
                  Processing error: {doc.processingError}
                </p>
              )}
            </article>
          ))}
        </div>
      )}

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete document?"
        description={
          deleteTarget
            ? `This permanently deletes "${deleteTarget.originalFilename}" from Supabase Storage and removes all associated vector embeddings.`
            : ''
        }
        confirmLabel="Delete document"
        busy={deleting}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={confirmDelete}
      />
    </div>
  );
}
