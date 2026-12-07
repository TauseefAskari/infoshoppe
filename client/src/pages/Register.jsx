import { useEffect, useState } from 'react';
import { AlertCircle, Eye, EyeOff, LockKeyhole, Mail, UserRound } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import AuthLayout from '../components/forms/AuthLayout';
import { useAuth } from '../hooks/useAuth';

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: '', email: '', password: '', confirmPassword: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  useEffect(() => {
    document.title = 'Create an account | Info Shoppee';
  }, []);

  async function submit(event) {
    event.preventDefault();
    setError('');
    if (form.password !== form.confirmPassword) {
      setError('Those passwords do not match. Check both fields and try again.');
      return;
    }
    setLoading(true);
    try {
      await register(form.name.trim(), form.email.trim(), form.password);
      navigate('/account', { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'We could not create your account. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthLayout
      title="Create your account"
      description="Set up your customer account to shop with Info Shoppee."
      asideTitle="A better way to shop starts here."
      asideDescription="Create an account to shop with Info Shoppee and keep your orders connected to you."
      switchPrompt="Already have an account?"
      switchLabel="Sign in"
      switchTo="/login"
    >
      <form onSubmit={submit} aria-busy={loading} className="space-y-4">
        {error && (
          <div role="alert" className="flex items-start gap-3 rounded-lg border border-brand/20 bg-brand/5 px-4 py-3 text-sm leading-5 text-brand-deep">
            <AlertCircle size={18} className="mt-0.5 shrink-0" aria-hidden="true" />
            <p>{error}</p>
          </div>
        )}

        <div>
          <label htmlFor="register-name" className="mb-2 block text-sm font-semibold text-ink">
            Full name
          </label>
          <div className="relative">
            <UserRound size={18} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-ink/50" aria-hidden="true" />
            <input
              id="register-name"
              name="name"
              type="text"
              autoComplete="name"
              required
              minLength={2}
              maxLength={100}
              value={form.name}
              onChange={(event) => {
                setForm((current) => ({ ...current, name: event.target.value }));
                if (error) setError('');
              }}
              className="min-h-12 w-full rounded-lg border border-ink/20 bg-white pl-11 pr-4 text-base text-ink transition-colors hover:border-ink/40 focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/15 disabled:cursor-not-allowed disabled:bg-surface"
            />
          </div>
        </div>

        <div>
          <label htmlFor="register-email" className="mb-2 block text-sm font-semibold text-ink">
            Email address
          </label>
          <div className="relative">
            <Mail size={18} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-ink/50" aria-hidden="true" />
            <input
              id="register-email"
              name="email"
              type="email"
              autoComplete="email"
              autoCapitalize="none"
              spellCheck="false"
              required
              maxLength={254}
              value={form.email}
              onChange={(event) => {
                setForm((current) => ({ ...current, email: event.target.value }));
                if (error) setError('');
              }}
              className="min-h-12 w-full rounded-lg border border-ink/20 bg-white pl-11 pr-4 text-base text-ink transition-colors hover:border-ink/40 focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/15 disabled:cursor-not-allowed disabled:bg-surface"
            />
          </div>
        </div>

        <div>
          <label htmlFor="register-password" className="mb-2 block text-sm font-semibold text-ink">
            Password
          </label>
          <div className="relative">
            <LockKeyhole size={18} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-ink/50" aria-hidden="true" />
            <input
              id="register-password"
              name="password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="new-password"
              required
              minLength={8}
              maxLength={72}
              aria-describedby="password-requirement"
              value={form.password}
              onChange={(event) => {
                setForm((current) => ({ ...current, password: event.target.value }));
                if (error) setError('');
              }}
              className="min-h-12 w-full rounded-lg border border-ink/20 bg-white py-2 pl-11 pr-12 text-base text-ink transition-colors hover:border-ink/40 focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/15 disabled:cursor-not-allowed disabled:bg-surface"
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
          <p id="password-requirement" className="mt-2 text-xs leading-5 text-ink/65">
            Use 8 to 72 characters.
          </p>
        </div>

        <div>
          <label htmlFor="register-confirm-password" className="mb-2 block text-sm font-semibold text-ink">
            Confirm password
          </label>
          <div className="relative">
            <LockKeyhole size={18} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-ink/50" aria-hidden="true" />
            <input
              id="register-confirm-password"
              name="confirmPassword"
              type={showConfirmPassword ? 'text' : 'password'}
              autoComplete="new-password"
              required
              minLength={8}
              maxLength={72}
              value={form.confirmPassword}
              onChange={(event) => {
                setForm((current) => ({ ...current, confirmPassword: event.target.value }));
                if (error) setError('');
              }}
              className="min-h-12 w-full rounded-lg border border-ink/20 bg-white py-2 pl-11 pr-12 text-base text-ink transition-colors hover:border-ink/40 focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/15 disabled:cursor-not-allowed disabled:bg-surface"
            />
            <button
              type="button"
              onClick={() => setShowConfirmPassword((visible) => !visible)}
              aria-label={showConfirmPassword ? 'Hide confirmation password' : 'Show confirmation password'}
              aria-pressed={showConfirmPassword}
              className="absolute right-2 top-1/2 grid h-9 w-9 -translate-y-1/2 place-items-center rounded-md text-ink/70 transition-colors hover:bg-surface hover:text-ink focus-visible:rounded-md"
            >
              {showConfirmPassword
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
          {loading ? 'Creating account...' : 'Create customer account'}
        </button>
      </form>
    </AuthLayout>
  );
}
