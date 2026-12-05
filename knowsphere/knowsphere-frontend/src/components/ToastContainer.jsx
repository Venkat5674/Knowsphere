import { X } from 'lucide-react';
import { useToast } from '../hooks/useToast.js';

export default function ToastContainer() {
  const { toasts, dismissToast } = useToast();

  if (!toasts.length) {
    return null;
  }

  return (
    <div
      aria-live="polite"
      className="fixed right-4 bottom-4 z-50 flex w-[calc(100vw-2rem)] max-w-sm flex-col gap-2.5"
    >
      {toasts.map((toast) => {
        const tone =
          toast.type === 'error'
            ? 'border-rose-500/30 bg-white text-rose-700 dark:bg-[#2f2f2f] dark:text-rose-200'
            : toast.type === 'success'
              ? 'border-emerald-500/30 bg-white text-[#0d0d0d] dark:bg-[#2f2f2f] dark:text-[#ececec]'
              : 'border-black/10 bg-white text-[#0d0d0d] dark:border-white/10 dark:bg-[#2f2f2f] dark:text-[#ececec]';

        return (
          <div
            key={toast.id}
            role={toast.type === 'error' ? 'alert' : 'status'}
            className={`flex items-start justify-between gap-3 rounded-2xl border p-4 shadow-lg ${tone}`}
          >
            <div className="min-w-0">
              {toast.title && <p className="text-xs font-semibold">{toast.title}</p>}
              {toast.message && <p className="mt-0.5 text-xs opacity-80">{toast.message}</p>}
            </div>
            <button
              type="button"
              onClick={() => dismissToast(toast.id)}
              aria-label="Dismiss notification"
              className="rounded-lg p-1 opacity-65 transition-opacity hover:opacity-100"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
