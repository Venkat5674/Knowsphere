import { useCallback, useEffect, useRef, useState } from 'react';
import { RefreshCw, RotateCcw, Search, Trash2, Upload } from 'lucide-react';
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

  // Poll automatically while any document is queued or actively processing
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

  return (
    <div className="mx-auto max-w-6xl space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">My Documents</h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Upload PDF or DOCX documents to extract text, generate 768-d Gemini embeddings, and index them for RAG chat.
          </p>
        </div>

        <button
          type="button"
          onClick={() => fetchDocs(searchQuery)}
          className="inline-flex h-10 items-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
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
        className={`rounded-xl border-2 border-dashed p-8 text-center transition-colors ${
          dragActive
            ? 'border-indigo-500 bg-indigo-50/50 dark:bg-indigo-950/30'
            : 'border-slate-300 bg-white dark:border-slate-700 dark:bg-slate-900'
        }`}
      >
        <Upload className="mx-auto h-7 w-7 text-slate-400" aria-hidden="true" />
        <p className="mt-3 text-sm font-medium text-slate-900 dark:text-white">
          Drag and drop a PDF or DOCX file here
        </p>
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
          Supported formats: PDF and DOCX up to 20 MB. Files are stored securely in Supabase Storage.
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
            className="inline-flex h-10 items-center gap-2 rounded-lg bg-indigo-600 px-4 text-xs font-medium text-white transition-colors hover:bg-indigo-700 disabled:opacity-60 whitespace-nowrap shrink-0"
          >
            <span>{uploadingFile ? 'Uploading...' : 'Select File'}</span>
          </button>
        </div>

        {uploadingFile && (
          <div className="mx-auto mt-5 max-w-md text-left">
            <div className="flex items-center justify-between text-xs text-slate-600 dark:text-slate-300">
              <span className="truncate">{uploadingFile}</span>
              <span className="font-mono tabular-nums">{uploadProgress}%</span>
            </div>
            <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
              <div
                className="h-full bg-indigo-600 transition-all duration-150"
                style={{ width: `${uploadProgress}%` }}
              />
            </div>
          </div>
        )}
      </section>

      {/* Search Bar */}
      <div className="relative max-w-md">
        <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
        <input
          type="search"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search documents by filename..."
          className="h-10 w-full rounded-lg border border-slate-200 bg-white pr-4 pl-10 text-sm text-slate-900 outline-none focus:border-indigo-600 dark:border-slate-700 dark:bg-slate-900 dark:text-white dark:focus:border-indigo-400"
        />
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-rose-200 bg-rose-50 px-5 py-4 text-sm text-rose-800 dark:border-rose-900/60 dark:bg-rose-950/50 dark:text-rose-200"
        >
          {error}
        </div>
      )}

      {/* Documents List */}
      {loading ? (
        <div className="space-y-3">
          {[0, 1, 2].map((row) => (
            <div key={row} className="h-20 animate-pulse rounded-xl bg-slate-200/70 dark:bg-slate-800" />
          ))}
        </div>
      ) : documents.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white px-6 py-12 text-center dark:border-slate-800 dark:bg-slate-900">
          <p className="text-sm font-medium text-slate-900 dark:text-white">No documents found</p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {searchQuery
              ? 'Try clearing your search query.'
              : 'Upload a PDF or DOCX document above to build your searchable knowledge base.'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4">
          {documents.map((doc) => (
            <article
              key={doc.id}
              className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900"
            >
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="min-w-0 flex-1">
                  <h2 className="truncate text-sm font-semibold text-slate-900 dark:text-white">
                    {doc.originalFilename}
                  </h2>
                  <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-500 tabular-nums dark:text-slate-400">
                    <span>{doc.fileType}</span>
                    <span aria-hidden="true">·</span>
                    <span>{formatBytes(doc.fileSize)}</span>
                    <span aria-hidden="true">·</span>
                    <span>{doc.totalChunks} chunks</span>
                    <span aria-hidden="true">·</span>
                    <span>Uploaded {formatTimestamp(doc.createdAt)}</span>
                  </div>
                </div>

                <div className="flex items-center gap-4 shrink-0">
                  <DocumentStatusLabel status={doc.status} />

                  {doc.status === 'FAILED' && (
                    <button
                      type="button"
                      disabled={retryingId === doc.id}
                      onClick={() => handleRetry(doc.id)}
                      className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 px-3 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 disabled:opacity-60 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
                    >
                      <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{retryingId === doc.id ? 'Retrying...' : 'Retry'}</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => setDeleteTarget(doc)}
                    aria-label={`Delete ${doc.originalFilename}`}
                    className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 px-3 text-xs font-medium text-rose-700 transition-colors hover:bg-rose-50 dark:border-slate-700 dark:text-rose-400 dark:hover:bg-rose-950/40 whitespace-nowrap shrink-0"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Delete</span>
                  </button>
                </div>
              </div>

              {doc.status === 'FAILED' && doc.processingError && (
                <p className="mt-3 rounded-lg bg-rose-50 px-3.5 py-2.5 text-xs text-rose-800 dark:bg-rose-950/40 dark:text-rose-200">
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
