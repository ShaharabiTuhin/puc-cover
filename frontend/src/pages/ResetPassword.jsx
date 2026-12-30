import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { apiPost } from '../lib/api';
import PasswordInput from '../components/PasswordInput';

const inputCls = 'w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-ustc-green focus:ring-2 focus:ring-ustc-green/25';
const labelCls = 'mb-1 block text-xs font-semibold tracking-wide text-slate-600 uppercase';

export default function ResetPassword() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const token = params.get('token') || '';
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    if (password !== confirm) {
      setError('Passwords do not match.');
      return;
    }
    setBusy(true);
    try {
      const res = await apiPost('/api/auth/reset-password', { token, password });
      setMessage(`${res.message} Taking you to sign in…`);
      setTimeout(() => navigate('/login'), 1500);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="mx-auto flex max-w-md flex-col px-4 py-14">
      <div className="rounded-2xl border border-slate-200 bg-white p-7 shadow-sm">
        <img src="/puc-logo.png" alt="Premier University" className="mx-auto h-24 w-auto" />
        <h1 className="mt-4 text-center font-display text-2xl font-bold text-ustc-navy">Set a new password</h1>
        {!token && (
          <p className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm font-medium text-red-700">
            This reset link is missing its token. Please request a new link.
          </p>
        )}
        <form onSubmit={submit} className="mt-6 space-y-4">
          <div>
            <label className={labelCls}>New password</label>
            <PasswordInput required minLength={8} className={inputCls} value={password} onChange={(e) => setPassword(e.target.value)} placeholder="At least 8 characters" />
          </div>
          <div>
            <label className={labelCls}>Confirm new password</label>
            <PasswordInput required minLength={8} className={inputCls} value={confirm} onChange={(e) => setConfirm(e.target.value)} placeholder="Type it again" />
          </div>
          {error && <p className="micro-shake rounded-lg bg-red-50 px-3 py-2 text-sm font-medium text-red-700">{error}</p>}
          {message && <p className="rounded-lg bg-emerald-50 px-3 py-2 text-sm font-medium text-ustc-deep">{message}</p>}
          <button disabled={busy || !token} className="w-full rounded-lg bg-ustc-green py-2.5 font-bold text-white transition hover:bg-ustc-deep disabled:opacity-50">
            {busy ? <><span className="micro-spinner" aria-hidden="true" />Updating…</> : 'Update password'}
          </button>
        </form>
        <p className="mt-5 text-center text-sm text-slate-600">
          <Link to="/login" className="font-semibold text-ustc-deep underline">
            Back to sign in
          </Link>
        </p>
      </div>
    </main>
  );
}
