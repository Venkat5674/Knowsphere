import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, Sparkles } from 'lucide-react';
import { useAuth } from '../hooks/useAuth.js';
import { useToast } from '../hooks/useToast.js';

export default function LoginPage() {
  const { login } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  const redirectTo = location.state?.from || '/dashboard';
  const initialQuestion = location.state?.initialQuestion;

  const handleSubmit = async (event) => {
    event.preventDefault();
    setErrorMessage('');

    if (!email.trim() || !password) {
      setErrorMessage('Please enter both your email address and password.');
      return;
    }

    setSubmitting(true);
    try {
      await login({ email: email.trim(), password });
      showToast({ type: 'success', title: 'Welcome back', message: 'Signed in to KnowSphere.' });
      navigate(redirectTo, {
        replace: true,
        state: initialQuestion ? { initialQuestion } : undefined,
      });
    } catch (err) {
      setErrorMessage(err?.message || 'Unable to sign in. Please verify your credentials.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-dvh flex-col justify-center bg-white px-4 py-10 sm:px-6 dark:bg-[#212121]">
      <div className="mx-auto w-full max-w-md">
        <div className="mb-7 text-center">
          <Link to="/" className="inline-flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#0d0d0d] text-white dark:bg-white dark:text-[#0d0d0d]">
              <Sparkles className="h-4 w-4" aria-hidden="true" />
            </span>
          </Link>
          <h1 className="mt-4 text-2xl font-semibold tracking-tight text-[#0d0d0d] dark:text-white">
            Welcome back
          </h1>
          <p className="mt-1.5 text-sm text-[#666666] dark:text-[#b4b4b4]">
            Sign in to access your KnowSphere workspace.
          </p>
        </div>

        <form
          onSubmit={handleSubmit}
          noValidate
          className="space-y-4 rounded-2xl border border-black/10 bg-[#f9f9f9] p-6 dark:border-white/10 dark:bg-[#2a2a2a]"
        >
          {errorMessage && (
            <div
              role="alert"
              className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-xs text-rose-700 dark:text-rose-200"
            >
              {errorMessage}
            </div>
          )}

          <div>
            <label htmlFor="login-email" className="block text-xs font-medium text-[#444444] dark:text-[#d4d4d4]">
              Email address
            </label>
            <input
              id="login-email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@company.com"
              className="mt-1.5 block h-11 w-full rounded-xl border border-black/10 bg-white px-3.5 text-sm text-[#0d0d0d] outline-none transition-colors focus:border-black/30 dark:border-white/10 dark:bg-[#212121] dark:text-white dark:focus:border-white/30"
            />
          </div>

          <div>
            <label htmlFor="login-password" className="block text-xs font-medium text-[#444444] dark:text-[#d4d4d4]">
              Password
            </label>
            <div className="relative mt-1.5">
              <input
                id="login-password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                className="block h-11 w-full rounded-xl border border-black/10 bg-white pr-10 pl-3.5 text-sm text-[#0d0d0d] outline-none transition-colors focus:border-black/30 dark:border-white/10 dark:bg-[#212121] dark:text-white dark:focus:border-white/30"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Hide characters' : 'Show characters'}
                className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded-lg p-1.5 text-[#737373] hover:text-[#0d0d0d] dark:hover:text-white"
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="h-11 w-full rounded-full bg-[#0d0d0d] px-4 text-sm font-medium text-white transition-opacity hover:opacity-85 disabled:opacity-50 dark:bg-white dark:text-[#0d0d0d]"
          >
            {submitting ? 'Signing in...' : 'Sign In'}
          </button>
        </form>

        <p className="mt-6 text-center text-xs text-[#666666] dark:text-[#b4b4b4]">
          Don&apos;t have an account?{' '}
          <Link
            to="/register"
            state={location.state}
            className="font-semibold text-[#0d0d0d] hover:underline dark:text-white"
          >
            Create an account
          </Link>
        </p>
      </div>
    </div>
  );
}
