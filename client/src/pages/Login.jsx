import { useEffect, useState } from 'react';
import { AlertCircle, Eye, EyeOff, LockKeyhole, Mail } from 'lucide-react';
import { useLocation, useNavigate } from 'react-router-dom';
import AuthLayout from '../components/forms/AuthLayout';
import { useAuth } from '../hooks/useAuth';

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [form, setForm] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  useEffect(() => {
    document.title = 'Sign in | Info Shoppee';
  }, []);

  async function submit(event) {
    event.preventDefault();
    setError('');
    setLoading(true);
    try {
      const user = await login(form.email.trim(), form.password);
      navigate(location.state?.from?.pathname || (user.role === 'admin' ? '/admin' : '/'), { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'We could not sign you in. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthLayout
      title="Welcome back"
      description="Sign in to view your Info Shoppee account and orders."
      asideTitle="Your account, right where you left it."
      asideDescription="Sign in to continue to your customer account or admin workspace."
      switchPrompt="New to Info Shoppee?"
      switchLabel="Create an account"
      switchTo="/register"
    >
      <form onSubmit={submit} aria-busy={loading} className="space-y-5">
        {error && (
          <div role="alert" className="flex items-start gap-3 rounded-lg border border-brand/20 bg-brand/5 px-4 py-3 text-sm leading-5 text-brand-deep">
            <AlertCircle size={18} className="mt-0.5 shrink-0" aria-hidden="true" />
            <p>{error}</p>
          </div>
        )}

        <div>
          <label htmlFor="login-email" className="mb-2 block text-sm font-semibold text-ink">
            Email address
          </label>
          <div className="relative">
            <Mail size={18} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-ink/50" aria-hidden="true" />
            <input
              id="login-email"
              name="email"
              type="email"
              autoComplete="username"
              autoCapitalize="none"
              spellCheck="false"
              required
              maxLength={254}
              value={form.email}
              onChange={(event) => {
                setForm((current) => ({ ...current, email: event.target.value }));
                if (error) setError('');
              }}
              className="min-h-12 w-full rounded-lg border border-ink/20 bg-white pl-11 pr-4 text-base text-ink transition-colors placeholder:text-ink/55 hover:border-ink/40 focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/15 disabled:cursor-not-allowed disabled:bg-surface"
            />
          </div>
        </div>

        <div>
          <label htmlFor="login-password" className="mb-2 block text-sm font-semibold text-ink">
            Password
          </label>
          <div className="relative">
            <LockKeyhole size={18} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-ink/50" aria-hidden="true" />
            <input
              id="login-password"
              name="password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="current-password"
              required
              minLength={8}
              maxLength={72}
              value={form.password}
              onChange={(event) => {
                setForm((current) => ({ ...current, password: event.target.value }));
                if (error) setError('');
              }}
              className="min-h-12 w-full rounded-lg border border-ink/20 bg-white py-2 pl-11 pr-12 text-base text-ink transition-colors placeholder:text-ink/55 hover:border-ink/40 focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/15 disabled:cursor-not-allowed disabled:bg-surface"
            />
            <button
              type="button"
              onClick={() => setShowPassword((visible) => !visible)}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              aria-pressed={showPassword}
              className="absolute right-2 top-1/2 grid h-9 w-9 -translate-y-1/2 place-items-center rounded-md text-ink/70 transition-colors hover:bg-surface hover:text-ink focus-visible:rounded-md"
            >
              {showPassword
                ? <EyeOff size={18} aria-hidden="true" />
                : <Eye size={18} aria-hidden="true" />}
            </button>
          </div>
        </div>

        <button
          type="submit"
          disabled={loading}
          className="btn-primary mt-2 w-full rounded-lg py-3 text-base shadow-sm transition-[background-color,box-shadow,transform] hover:shadow-lift active:translate-y-px disabled:transform-none disabled:shadow-none"
        >
          {loading ? 'Signing in...' : 'Sign in'}
        </button>
      </form>
    </AuthLayout>
  );
}
