import { useCallback, useEffect, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { fetchSystemHealth } from '../services/healthService.js';
import { formatTimestamp } from '../utils/formatters.js';

export default function SystemHealthPanel() {
  const [health, setHealth] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const checkHealth = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchSystemHealth();
      setHealth(data);
    } catch (err) {
      setHealth(null);
      setError(err?.message || 'Unable to connect to the backend health endpoint.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    checkHealth();
  }, [checkHealth]);

  return (
    <section
      aria-label="Backend Connectivity Check"
      className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900"
    >
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-4 dark:border-slate-800">
        <div>
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            Backend API &amp; Vector Store Check
          </h2>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Live probe against <span className="font-mono text-xs">GET /api/health</span> on your Spring Boot server.
          </p>
        </div>

        <button
          type="button"
          onClick={checkHealth}
          disabled={loading}
          className="inline-flex h-10 items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 text-xs font-medium text-slate-800 transition-colors hover:bg-slate-50 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700 whitespace-nowrap shrink-0"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} aria-hidden="true" />
          <span>{loading ? 'Checking...' : 'Re-check API'}</span>
        </button>
      </div>

      {loading && (
        <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-3" role="status" aria-live="polite">
          {[0, 1, 2].map((slot) => (
            <div
              key={slot}
              className="h-20 animate-pulse rounded-lg bg-slate-100 dark:bg-slate-800"
            />
          ))}
        </div>
      )}

      {!loading && error && (
        <div
          role="alert"
          className="mt-5 rounded-lg border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-200"
        >
          <p className="font-medium">Backend unreachable</p>
          <p className="mt-1 text-rose-700 dark:text-rose-300">{error}</p>
          <p className="mt-2 font-mono text-xs text-rose-700/90 dark:text-rose-300/90">
            Start the Spring Boot server on port 8080 and verify VITE_API_BASE_URL in .env.
          </p>
        </div>
      )}

      {!loading && health && (
        <dl className="mt-5 grid grid-cols-1 gap-6 sm:grid-cols-4">
          <div>
            <dt className="text-xs font-medium text-slate-500 dark:text-slate-400">Service Status</dt>
            <dd
              className={`mt-1.5 text-sm font-semibold ${
                health.status === 'UP'
                  ? 'text-emerald-700 dark:text-emerald-400'
                  : 'text-amber-700 dark:text-amber-400'
              }`}
            >
              {health.status}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-medium text-slate-500 dark:text-slate-400">PostgreSQL</dt>
            <dd className="mt-1.5 text-sm font-semibold text-slate-900 dark:text-slate-100">
              {health.database?.reachable ? 'Connected' : 'Disconnected'}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-medium text-slate-500 dark:text-slate-400">pgvector Extension</dt>
            <dd className="mt-1.5 font-mono text-sm font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
              {health.database?.pgvectorEnabled
                ? `Enabled (${health.database.pgvectorVersion || 'vector'})`
                : 'Not enabled'}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-medium text-slate-500 dark:text-slate-400">Last Checked</dt>
            <dd className="mt-1.5 font-mono text-xs text-slate-700 dark:text-slate-300 tabular-nums">
              {formatTimestamp(health.timestamp)}
            </dd>
          </div>
        </dl>
      )}
    </section>
  );
}
