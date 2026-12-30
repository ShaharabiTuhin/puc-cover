import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { apiPost } from '../lib/api';
import { useAuth } from '../lib/auth';
import PasswordInput from '../components/PasswordInput';

const inputCls = 'w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-ustc-green focus:ring-2 focus:ring-ustc-green/25';
const labelCls = 'mb-1 block text-xs font-semibold tracking-wide text-slate-600 uppercase';

export default function Login() {
  const { loginWith } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const res = await apiPost('/api/auth/login', { email, password });
      loginWith(res.token, res.user);
      navigate(res.user.mustChangePassword ? '/set-new-password' : res.user.role === 'admin' ? '/admin' : '/create');
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="mx-auto flex max-w-md flex-col px-4 py-14">
      <div className="rounded-2xl border border-slate-200 bg-white p-7 shadow-sm">
        <img src="/puc-logo.png" alt="Premier University" className="mx-auto h-28 w-auto" />
        <h1 className="mt-4 text-center font-display text-2xl font-bold text-ustc-navy">Welcome back</h1>
        <p className="mt-1 text-center text-sm text-slate-600">Sign in to access your saved covers and profile. University email is recommended, but not mandatory — a personal email works too.</p>
        <form onSubmit={submit} className="mt-6 space-y-4">
          <div>
            <label className={labelCls}>Email</label>
            <input type="email" required className={inputCls} value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" />
          </div>
          <div>
            <label className={labelCls}>Password</label>
            <PasswordInput required className={inputCls} value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" />
          </div>
          {error && <p className="micro-shake rounded-lg bg-red-50 px-3 py-2 text-sm font-medium text-red-700">{error}</p>}
          <button disabled={busy} className="w-full rounded-lg bg-ustc-green py-2.5 font-bold text-white transition hover:bg-ustc-deep disabled:opacity-50">
            {busy ? <><span className="micro-spinner" aria-hidden="true" />Signing in…</> : 'Sign in'}
          </button>
        </form>
        <p className="mt-4 text-center text-sm">
          <Link to="/forgot-password" className="font-semibold text-ustc-deep underline">
            Forgot password?
          </Link>
        </p>
        <p className="mt-3 text-center text-sm text-slate-600">
          New here?{' '}
          <Link to="/register" className="font-semibold text-ustc-deep underline">
            Create an account
          </Link>
        </p>
      </div>
    </main>
  );
}
