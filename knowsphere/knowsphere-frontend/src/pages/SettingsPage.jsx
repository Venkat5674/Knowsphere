import { useNavigate } from 'react-router-dom';
import { LogOut, Moon, ShieldCheck, Sun } from 'lucide-react';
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
        <h1 className="text-xl font-semibold tracking-tight text-[#0d0d0d] sm:text-2xl dark:text-white">
          Settings
        </h1>
        <p className="mt-1 text-sm text-[#666666] dark:text-[#b4b4b4]">
          Review your KnowSphere account details and workspace appearance preferences.
        </p>
      </div>

      {/* Profile Section */}
      <section className="rounded-2xl border border-black/10 bg-white p-5 sm:p-6 dark:border-white/10 dark:bg-[#2a2a2a]">
        <h2 className="text-sm font-semibold text-[#0d0d0d] dark:text-white">User Profile</h2>
        <dl className="mt-4 divide-y divide-black/[0.06] text-sm dark:divide-white/[0.08]">
          <div className="flex flex-wrap justify-between gap-2 py-3">
            <dt className="text-[#666666] dark:text-[#b4b4b4]">Full Name</dt>
            <dd className="font-medium text-[#0d0d0d] dark:text-white">{user?.fullName || '—'}</dd>
          </div>
          <div className="flex flex-wrap justify-between gap-2 py-3">
            <dt className="text-[#666666] dark:text-[#b4b4b4]">Email Address</dt>
            <dd className="font-mono text-xs text-[#0d0d0d] dark:text-white">{user?.email || '—'}</dd>
          </div>
          <div className="flex flex-wrap justify-between gap-2 py-3">
            <dt className="text-[#666666] dark:text-[#b4b4b4]">Member Since</dt>
            <dd className="font-mono text-xs text-[#555555] tabular-nums dark:text-[#b4b4b4]">
              {formatTimestamp(user?.createdAt)}
            </dd>
          </div>
        </dl>
      </section>

      {/* Theme Preference */}
      <section className="rounded-2xl border border-black/10 bg-white p-5 sm:p-6 dark:border-white/10 dark:bg-[#2a2a2a]">
        <h2 className="text-sm font-semibold text-[#0d0d0d] dark:text-white">Theme Preference</h2>
        <p className="mt-1 text-xs text-[#666666] dark:text-[#b4b4b4]">
          Choose how KnowSphere renders across your workspace.
        </p>

        <div className="mt-4 grid grid-cols-2 gap-3 sm:max-w-sm">
          {[
            { value: 'light', label: 'Light', icon: Sun },
            { value: 'dark', label: 'Dark', icon: Moon },
          ].map(({ value, label, icon: Icon }) => {
            const active = theme === value;
            return (
              <button
                key={value}
                type="button"
                onClick={() => setTheme(value)}
                className={`flex items-center justify-center gap-2 rounded-xl border px-4 py-2.5 text-xs font-medium transition-colors ${
                  active
                    ? 'border-[#0d0d0d] bg-[#f4f4f4] text-[#0d0d0d] dark:border-white dark:bg-[#212121] dark:text-white'
                    : 'border-black/10 bg-white text-[#555555] hover:bg-black/[0.03] dark:border-white/10 dark:bg-[#2f2f2f] dark:text-[#b4b4b4] dark:hover:bg-white/[0.06]'
                }`}
              >
                <Icon className="h-4 w-4" aria-hidden="true" />
                <span>{label}</span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Account Session */}
      <section className="rounded-2xl border border-black/10 bg-white p-5 sm:p-6 dark:border-white/10 dark:bg-[#2a2a2a]">
        <div className="flex items-start gap-3">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
            <ShieldCheck className="h-4 w-4" aria-hidden="true" />
          </span>
          <div>
            <h2 className="text-sm font-semibold text-[#0d0d0d] dark:text-white">Account &amp; Session</h2>
            <p className="mt-1 text-xs leading-relaxed text-[#666666] dark:text-[#b4b4b4]">
              Your session is secured via HttpOnly JWT cookies and isolated to your private documents and vector index.
            </p>
          </div>
        </div>

        <div className="mt-5">
          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex h-10 items-center gap-2 rounded-full border border-rose-500/30 bg-rose-500/10 px-4 text-xs font-medium text-rose-700 transition-colors hover:bg-rose-500/15 dark:text-rose-300"
          >
            <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Sign out of KnowSphere</span>
          </button>
        </div>
      </section>
    </div>
  );
}
