import { useState } from 'react';
import { Link } from 'react-router-dom';
import { apiPost } from '../lib/api';

const inputCls = 'w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-ustc-green focus:ring-2 focus:ring-ustc-green/25';
const labelCls = 'mb-1 block text-xs font-semibold tracking-wide text-slate-600 uppercase';

export default function ForgotPassword() {
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      const res = await apiPost('/api/auth/forgot-password', { email });
      setMessage(res.message);
    } catch (err) {
      setMessage(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="mx-auto flex max-w-md flex-col px-4 py-14">
      <div className="rounded-2xl border border-slate-200 bg-white p-7 shadow-sm">
        <img src="/puc-logo.png" alt="Premier University" className="mx-auto h-24 w-auto" />
        <h1 className="mt-4 text-center font-display text-2xl font-bold text-ustc-navy">Forgot password?</h1>
        <p className="mt-1 text-center text-sm text-slate-600">
          Enter your account email and we will send you a link to set a new password.
        </p>
        <form onSubmit={submit} className="mt-6 space-y-4">
          <div>
            <label className={labelCls}>Email</label>
            <input type="email" required className={inputCls} value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" />
          </div>
          {message && <p className="rounded-lg bg-emerald-50 px-3 py-2 text-sm font-medium text-ustc-deep">{message}</p>}
          <button disabled={busy} className="w-full rounded-lg bg-ustc-green py-2.5 font-bold text-white transition hover:bg-ustc-deep disabled:opacity-50">
            {busy ? <><span className="micro-spinner" aria-hidden="true" />Sending…</> : 'Send reset link'}
          </button>
        </form>
        <p className="mt-5 text-center text-sm text-slate-600">
          Remembered it?{' '}
          <Link to="/login" className="font-semibold text-ustc-deep underline">
            Sign in
          </Link>
        </p>
      </div>
    </main>
  );
}
