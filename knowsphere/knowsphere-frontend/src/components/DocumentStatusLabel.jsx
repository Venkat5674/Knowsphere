const STATUS_META = {
  UPLOADING: { label: 'Uploading', className: 'text-slate-600 dark:text-slate-300' },
  UPLOADED: { label: 'Queued', className: 'text-amber-700 dark:text-amber-400' },
  PROCESSING: { label: 'Processing', className: 'text-indigo-700 dark:text-indigo-400' },
  COMPLETED: { label: 'Completed', className: 'text-emerald-700 dark:text-emerald-400' },
  FAILED: { label: 'Failed', className: 'text-rose-700 dark:text-rose-400' },
};

export default function DocumentStatusLabel({ status }) {
  const meta = STATUS_META[status] || {
    label: status || 'Unknown',
    className: 'text-slate-600 dark:text-slate-400',
  };

  return <span className={`text-xs font-semibold ${meta.className}`}>{meta.label}</span>;
}
