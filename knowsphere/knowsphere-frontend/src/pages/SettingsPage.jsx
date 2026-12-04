import { useNavigate } from 'react-router-dom';
import { LogOut } from 'lucide-react';
import { useAuth } from '../hooks/useAuth.js';
import { useTheme } from '../hooks/useTheme.js';
import { useToast } from '../hooks/useToast.js';
import { formatTimestamp } from '../utils/formatters.js';

export default function SettingsPage() {
  const { user, logout } = useAuth();
  const { theme, setTheme } = useTheme();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    showToast({ type: 'success', title: 'Signed out', message: 'Your session has ended.' });
    navigate('/login');
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">Settings</h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Review your KnowSphere account details and workspace appearance preferences.
        </p>
      </div>

      {/* Profile Section */}
      <section className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
        <h2 className="text-sm font-semibold text-slate-900 dark:text-white">User Profile</h2>
        <dl className="mt-4 divide-y divide-slate-100 text-sm dark:divide-slate-800">
          <div className="flex flex-wrap justify-between gap-2 py-3">
            <dt className="text-slate-500 dark:text-slate-400">Full Name</dt>
            <dd className="font-medium text-slate-900 dark:text-white">{user?.fullName || '—'}</dd>
          </div>
          <div className="flex flex-wrap justify-between gap-2 py-3">
            <dt className="text-slate-500 dark:text-slate-400">Email Address</dt>
            <dd className="font-mono text-xs text-slate-900 dark:text-white">{user?.email || '—'}</dd>
          </div>
          <div className="flex flex-wrap justify-between gap-2 py-3">
            <dt className="text-slate-500 dark:text-slate-400">Member Since</dt>
            <dd className="font-mono text-xs text-slate-700 tabular-nums dark:text-slate-300">
              {formatTimestamp(user?.createdAt)}
            </dd>
          </div>
        </dl>
      </section>

      {/* Theme Preference */}
      <section className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
        <h2 className="text-sm font-semibold text-slate-900 dark:text-white">Theme Preference</h2>
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
          Choose how KnowSphere renders across your workspace.
        </p>

        <div className="mt-4 inline-flex items-center gap-1 rounded-lg bg-slate-100 p-1 dark:bg-slate-800">
          {[
            { value: 'light', label: 'Light' },
            { value: 'dark', label: 'Dark' },
          ].map((option) => (
            <button
              key={option.value}
              type="button"
              onClick={() => setTheme(option.value)}
              className={`rounded-md px-4 py-1.5 text-xs font-medium transition-colors ${
                theme === option.value
                  ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-white'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
              }`}
            >
              {option.label}
            </button>
          ))}
        </div>
      </section>

      {/* Account Session */}
      <section className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
        <h2 className="text-sm font-semibold text-slate-900 dark:text-white">Account &amp; Session</h2>
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
          Your session is secured via HttpOnly JWT cookies and isolated to your private documents and vector index.
        </p>

        <div className="mt-4">
          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex h-10 items-center gap-2 rounded-lg border border-rose-200 bg-rose-50 px-4 text-xs font-medium text-rose-700 transition-colors hover:bg-rose-100 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300 dark:hover:bg-rose-950/70"
          >
            <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Sign out of KnowSphere</span>
          </button>
        </div>
      </section>
    </div>
  );
}
