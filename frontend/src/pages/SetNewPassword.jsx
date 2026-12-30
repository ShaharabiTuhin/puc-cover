import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { apiPost } from '../lib/api';
import { useAuth } from '../lib/auth';
import PasswordInput from '../components/PasswordInput';

const inputCls = 'w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-ustc-green focus:ring-2 focus:ring-ustc-green/25';
const labelCls = 'mb-1 block text-xs font-semibold tracking-wide text-slate-600 uppercase';

export default function SetNewPassword() {
  const { user, setUser } = useAuth();
  const navigate = useNavigate();
  const [current, setCurrent] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    if (password !== confirm) {
      setError('New passwords do not match');
      return;
    }
    setBusy(true);
    setError('');
    try {
      const res = await apiPost('/api/auth/change-password', { currentPassword: current, newPassword: password });
      setUser(res.user);
      navigate('/create');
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
        <p className="mt-1 text-center text-sm text-slate-600">
          {user?.mustChangePassword
            ? 'You signed in with a temporary password. Please set your own password to continue.'
            : 'Choose a new password for your account.'}
        </p>
        <form onSubmit={submit} className="mt-6 space-y-4">
          <div>
            <label className={labelCls}>Temporary / current password</label>
            <PasswordInput required className={inputCls} value={current} onChange={(e) => setCurrent(e.target.value)} />
          </div>
          <div>
            <label className={labelCls}>New password (min 8 characters)</label>
            <PasswordInput required minLength={8} className={inputCls} value={password} onChange={(e) => setPassword(e.target.value)} />
          </div>
          <div>
            <label className={labelCls}>Confirm new password</label>
            <PasswordInput required minLength={8} className={inputCls} value={confirm} onChange={(e) => setConfirm(e.target.value)} />
          </div>
          {error && <p className="micro-shake rounded-lg bg-red-50 px-3 py-2 text-sm font-medium text-red-700">{error}</p>}
          <button disabled={busy} className="w-full rounded-lg bg-ustc-green px-4 py-2.5 text-sm font-bold text-white hover:bg-ustc-deep disabled:opacity-60">
            {busy ? <><span className="micro-spinner" aria-hidden="true" />Saving…</> : 'Set new password'}
          </button>
        </form>
      </div>
    </main>
  );
}
