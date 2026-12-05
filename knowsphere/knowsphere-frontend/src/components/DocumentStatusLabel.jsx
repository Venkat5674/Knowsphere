const STATUS_META = {
  UPLOADING: {
    label: 'Uploading',
    pill: 'bg-slate-100 text-slate-700 ring-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:ring-slate-700',
    dot: 'bg-slate-500 animate-pulse',
  },
  UPLOADED: {
    label: 'Queued',
    pill: 'bg-amber-50 text-amber-700 ring-amber-200/80 dark:bg-amber-950/50 dark:text-amber-300 dark:ring-amber-800/60',
    dot: 'bg-amber-500 animate-pulse',
  },
  PROCESSING: {
    label: 'Processing',
    pill: 'bg-indigo-50 text-indigo-700 ring-indigo-200/80 dark:bg-indigo-950/50 dark:text-indigo-300 dark:ring-indigo-800/60',
    dot: 'bg-indigo-500 animate-pulse',
  },
  COMPLETED: {
    label: 'Completed',
    pill: 'bg-emerald-50 text-emerald-700 ring-emerald-200/80 dark:bg-emerald-950/50 dark:text-emerald-300 dark:ring-emerald-800/60',
    dot: 'bg-emerald-500',
  },
  FAILED: {
    label: 'Failed',
    pill: 'bg-rose-50 text-rose-700 ring-rose-200/80 dark:bg-rose-950/50 dark:text-rose-300 dark:ring-rose-800/60',
    dot: 'bg-rose-500',
  },
};

export default function DocumentStatusLabel({ status }) {
  const meta = STATUS_META[status] || {
    label: status || 'Unknown',
    pill: 'bg-slate-100 text-slate-600 ring-slate-200 dark:bg-slate-800 dark:text-slate-400 dark:ring-slate-700',
    dot: 'bg-slate-400',
  };

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 whitespace-nowrap ${meta.pill}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${meta.dot}`} aria-hidden="true" />
      <span>{meta.label}</span>
    </span>
  );
}
