import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../lib/auth';
import { Alert, BrandMark, Button, Field, Input } from '../components/ui';

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function onSubmit(e) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await login(username, password);
      navigate('/app');
    } catch (err) {
      setError(err.message || 'Login failed');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <aside className="relative hidden overflow-hidden bg-[var(--color-ink)] lg:block">
        <img
          src="https://images.unsplash.com/photo-1586773860418-d37222d8fce3?auto=format&fit=crop&w=1400&q=80"
          alt=""
          className="anim-hero-media h-full w-full object-cover opacity-70"
        />
        <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(12,18,24,0.25),rgba(12,18,24,0.85))]" />
        <div className="absolute inset-x-0 bottom-0 p-10 text-white">
          <BrandMark light className="text-2xl" />
          <p className="mt-4 max-w-sm text-sm leading-relaxed text-white/70">
            Secure access for hospitals, agencies, and administrators.
          </p>
        </div>
      </aside>

      <div className="flex flex-col justify-center px-6 py-12 md:px-12">
        <div className="mx-auto w-full max-w-md anim-rise">
          <Link to="/" className="lg:hidden">
            <BrandMark />
          </Link>
          <h1 className="mt-8 font-display text-4xl font-bold tracking-tight text-[var(--color-ink)] lg:mt-0">
            Sign in
          </h1>
          <p className="mt-2 text-[var(--color-ink-soft)]">
            Use the credentials assigned to your organization.
          </p>

          <form className="mt-8 space-y-5" onSubmit={onSubmit}>
            {error ? <Alert>{error}</Alert> : null}
            <Field label="Username">
              <Input
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                autoComplete="username"
                required
              />
            </Field>
            <Field label="Password">
              <Input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="current-password"
                required
              />
            </Field>
            <Button type="submit" variant="brand" className="w-full" disabled={loading}>
              {loading ? 'Signing in…' : 'Continue'}
            </Button>
          </form>

          <p className="mt-8 text-sm text-[var(--color-mute)]">
            Looking for a report?{' '}
            <Link to="/" className="font-semibold text-[var(--color-brand)]">
              Find Report
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
