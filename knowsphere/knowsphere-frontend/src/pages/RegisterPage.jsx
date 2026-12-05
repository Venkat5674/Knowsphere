import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, Sparkles } from 'lucide-react';
import { useAuth } from '../hooks/useAuth.js';
import { useToast } from '../hooks/useToast.js';

export default function RegisterPage() {
  const { register } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const redirectTo = location.state?.from || '/dashboard';
  const initialQuestion = location.state?.initialQuestion;

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});

  const handleSubmit = async (event) => {
    event.preventDefault();
    setErrorMessage('');
    setFieldErrors({});

    const nextFieldErrors = {};
    if (fullName.trim().length < 2) {
      nextFieldErrors.fullName = 'Full name must be at least 2 characters.';
    }
    if (!email.trim() || !email.includes('@')) {
      nextFieldErrors.email = 'Please enter a valid email address.';
    }
    if (password.length < 8) {
      nextFieldErrors.password = 'Password must be at least 8 characters.';
    }
    if (password !== confirmPassword) {
      nextFieldErrors.confirmPassword = 'Passwords do not match.';
    }

    if (Object.keys(nextFieldErrors).length > 0) {
      setFieldErrors(nextFieldErrors);
      return;
    }

    setSubmitting(true);
    try {
      await register({ fullName: fullName.trim(), email: email.trim(), password });
      showToast({ type: 'success', title: 'Account created', message: 'Welcome to KnowSphere.' });
      navigate(redirectTo, {
        replace: true,
        state: initialQuestion ? { initialQuestion } : undefined,
      });
    } catch (err) {
      if (err?.fieldErrors) {
        setFieldErrors(err.fieldErrors);
      }
      setErrorMessage(err?.message || 'Unable to create your account.');
    } finally {
      setSubmitting(false);
    }
  };

  const inputClass =
    'mt-1.5 block h-11 w-full rounded-xl border border-black/10 bg-white px-3.5 text-sm text-[#0d0d0d] outline-none transition-colors focus:border-black/30 dark:border-white/10 dark:bg-[#212121] dark:text-white dark:focus:border-white/30';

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
            Create your account
          </h1>
          <p className="mt-1.5 text-sm text-[#666666] dark:text-[#b4b4b4]">
            Start uploading documents and querying them with Gemini citations.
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
            <label htmlFor="reg-name" className="block text-xs font-medium text-[#444444] dark:text-[#d4d4d4]">
              Full name
            </label>
            <input
              id="reg-name"
              type="text"
              autoComplete="name"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Alex Rivera"
              className={inputClass}
            />
            {fieldErrors.fullName && <p className="mt-1 text-xs text-rose-600">{fieldErrors.fullName}</p>}
          </div>

          <div>
            <label htmlFor="reg-email" className="block text-xs font-medium text-[#444444] dark:text-[#d4d4d4]">
              Email address
            </label>
            <input
              id="reg-email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@company.com"
              className={inputClass}
            />
            {fieldErrors.email && <p className="mt-1 text-xs text-rose-600">{fieldErrors.email}</p>}
          </div>

          <div>
            <label htmlFor="reg-password" className="block text-xs font-medium text-[#444444] dark:text-[#d4d4d4]">
              Password
            </label>
            <div className="relative mt-1.5">
              <input
                id="reg-password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="new-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimum 8 characters"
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
            {fieldErrors.password && <p className="mt-1 text-xs text-rose-600">{fieldErrors.password}</p>}
          </div>

          <div>
            <label htmlFor="reg-confirm" className="block text-xs font-medium text-[#444444] dark:text-[#d4d4d4]">
              Confirm password
            </label>
            <input
              id="reg-confirm"
              type={showPassword ? 'text' : 'password'}
              autoComplete="new-password"
              required
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Re-enter your password"
              className={inputClass}
            />
            {fieldErrors.confirmPassword && (
              <p className="mt-1 text-xs text-rose-600">{fieldErrors.confirmPassword}</p>
            )}
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="mt-2 h-11 w-full rounded-full bg-[#0d0d0d] px-4 text-sm font-medium text-white transition-opacity hover:opacity-85 disabled:opacity-50 dark:bg-white dark:text-[#0d0d0d]"
          >
            {submitting ? 'Creating account...' : 'Create Account'}
          </button>
        </form>

        <p className="mt-6 text-center text-xs text-[#666666] dark:text-[#b4b4b4]">
          Already have an account?{' '}
          <Link to="/login" className="font-semibold text-[#0d0d0d] hover:underline dark:text-white">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
