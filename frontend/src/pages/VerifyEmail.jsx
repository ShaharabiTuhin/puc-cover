import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { apiPost } from '../lib/api';

export default function VerifyEmail() {
  const [params] = useSearchParams();
  const token = params.get('token') || '';
  const [message, setMessage] = useState('Verifying your email…');
  const [ok, setOk] = useState(false);

  useEffect(() => {
    if (!token) {
      setMessage('This verification link is missing its token. Please request a new one from your profile.');
      return;
    }
    apiPost('/api/auth/verify-email', { token })
      .then((res) => {
        setOk(true);
        setMessage(res.message);
      })
      .catch((err) => setMessage(err.message));
  }, [token]);

  return (
    <main className="mx-auto flex max-w-md flex-col px-4 py-14">
      <div className="rounded-2xl border border-slate-200 bg-white p-7 text-center shadow-sm">
        <img src="/puc-logo.png" alt="Premier University" className="mx-auto h-24 w-auto" />
        <h1 className="mt-4 font-display text-2xl font-bold text-ustc-navy">Email verification</h1>
        <p className={`mt-3 rounded-lg px-3 py-2 text-sm font-medium ${ok ? 'bg-emerald-50 text-ustc-deep' : 'bg-slate-50 text-slate-600'}`}>
          {ok ? 'Email verified ✓ — ' : ''}
          {message}
        </p>
        <p className="mt-5 text-sm text-slate-600">
          <Link to="/login" className="font-semibold text-ustc-deep underline">
            Go to sign in
          </Link>
        </p>
      </div>
    </main>
  );
}
