import { useState } from 'react';
import { apiPost } from '../lib/api';

const inputCls = 'w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-ustc-green focus:ring-2 focus:ring-ustc-green/25';
const labelCls = 'mb-1 block text-xs font-semibold tracking-wide text-slate-600 uppercase';

export default function Requests() {
  const [form, setForm] = useState({ type: 'suggestion', title: '', details: '' });
  const [message, setMessage] = useState('');
  const [isError, setIsError] = useState(false);
  const [busy, setBusy] = useState(false);

  const set = (key, value) => setForm((current) => ({ ...current, [key]: value }));

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setMessage('');
    setIsError(false);
    try {
      await apiPost('/api/requests', form);
      setForm({ type: 'suggestion', title: '', details: '' });
      setMessage('Your request has been sent to the admin team.');
    } catch (error) {
      setMessage(error.message);
      setIsError(true);
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="mx-auto max-w-2xl px-4 py-12">
      <div className="rounded-2xl border border-slate-200 bg-white p-7 shadow-sm">
        <h1 className="font-display text-2xl font-bold text-ustc-navy">Suggestions &amp; update requests</h1>
        <p className="mt-1 text-sm text-slate-600">
          Share an idea or request an update. Your submission will be visible to the admin team.
        </p>
        <form onSubmit={submit} className="mt-6 space-y-4">
          <div>
            <label className={labelCls} htmlFor="request-type">Request type</label>
            <select id="request-type" className={inputCls} value={form.type} onChange={(e) => set('type', e.target.value)}>
              <option value="suggestion">Suggestion</option>
              <option value="update">Update request</option>
              <option value="teacher-add">Request to add a teacher</option>
              <option value="course-add">Request to add a course</option>
            </select>
          </div>
          <div>
            <label className={labelCls} htmlFor="request-title">Title</label>
            <input
              id="request-title"
              required
              maxLength={120}
              className={inputCls}
              value={form.title}
              onChange={(e) => set('title', e.target.value)}
              placeholder="A short summary"
            />
          </div>
          <div>
            <label className={labelCls} htmlFor="request-details">Details</label>
            <textarea
              id="request-details"
              required
              maxLength={2000}
              rows={5}
              className={inputCls}
              value={form.details}
              onChange={(e) => set('details', e.target.value)}
              placeholder="Describe your suggestion or the update needed"
            />
          </div>
          {message && (
            <p className={`rounded-lg px-3 py-2 text-sm font-medium ${isError ? 'bg-red-50 text-red-700' : 'bg-emerald-50 text-ustc-deep'}`}>
              {message}
            </p>
          )}
          <button
            disabled={busy}
            className="w-full rounded-lg bg-ustc-green py-2.5 font-bold text-white transition hover:bg-ustc-deep disabled:opacity-50"
          >
            {busy ? 'Sending…' : 'Send request'}
          </button>
        </form>
      </div>
    </main>
  );
}
