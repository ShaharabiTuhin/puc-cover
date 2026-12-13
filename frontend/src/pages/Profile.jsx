import { useEffect, useState } from 'react';
import localDepartments from '../data/departments.json';
import { apiGet, apiPost, apiPut } from '../lib/api';
import { useAuth } from '../lib/auth';

const inputCls = 'w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-ustc-green focus:ring-2 focus:ring-ustc-green/25';
const labelCls = 'mb-1 block text-xs font-semibold tracking-wide text-slate-600 uppercase';

export default function Profile() {
  const { user, setUser } = useAuth();
  const [departments, setDepartments] = useState(localDepartments);
  const [form, setForm] = useState(null);
  const [note, setNote] = useState('');

  useEffect(() => {
    apiGet('/api/departments').then((list) => { if (Array.isArray(list) && list.length) setDepartments(list); }).catch(() => {});
  }, []);

  useEffect(() => {
    if (user) {
      setForm({
        name: user.name || '', studentId: user.studentId || '', contactNo: user.contactNo || '',
        department: user.department || 'CSE', semester: user.semester || '1st', section: user.section || '', batch: user.batch || '',
        group: user.group || '', sessionTerm: user.sessionTerm || 'Fall', sessionYear: user.sessionYear || '2026',
      });
    }
  }, [user]);

  if (!form) return <main className="mx-auto max-w-lg px-4 py-14 text-center text-slate-500">Loading…</main>;
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  const submit = async (e) => {
    e.preventDefault();
    try {
      const updated = await apiPut('/api/auth/profile', form);
      setUser(updated);
      setNote('Profile saved. New covers will use these details automatically.');
    } catch (err) {
      setNote(err.message);
    }
  };

  const resendVerification = async () => {
    try {
      const res = await apiPost('/api/auth/resend-verification', {});
      setNote(res.message);
    } catch (err) {
      setNote(err.message);
    }
  };

  return (
    <main className="mx-auto max-w-lg px-4 py-12">
      <div className="rounded-2xl border border-slate-200 bg-white p-7 shadow-sm">
        <h1 className="font-display text-2xl font-bold text-ustc-navy">My profile</h1>
        <p className="mt-1 text-sm text-slate-600">
          Signed in as <strong>{user.email}</strong> ({user.role}). These details auto-fill the cover builder.
        </p>
        {user.emailVerified ? (
          <p className="mt-2 w-fit rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-ustc-deep">Email verified ✓</p>
        ) : (
          <p className="mt-2 text-xs text-slate-500">
            Email not verified yet.{' '}
            <button type="button" onClick={resendVerification} className="font-semibold text-ustc-deep underline">
              Resend verification email
            </button>
          </p>
        )}
        <form onSubmit={submit} className="mt-6 grid grid-cols-2 gap-4">
          <div className="col-span-2">
            <label className={labelCls}>Full name</label>
            <input className={inputCls} value={form.name} onChange={(e) => set('name', e.target.value)} />
          </div>
          <div>
            <label className={labelCls}>Student ID</label>
            <input className={inputCls} value={form.studentId} onChange={(e) => set('studentId', e.target.value)} />
          </div>
          <div>
            <label className={labelCls}>Contact No</label>
            <input className={inputCls} value={form.contactNo} onChange={(e) => set('contactNo', e.target.value)} />
          </div>
          <div className="col-span-2">
            <label className={labelCls}>Department</label>
            <select className={inputCls} value={form.department} onChange={(e) => set('department', e.target.value)}>
              {departments.map((d) => (
                <option key={d.code} value={d.code}>
                  {d.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className={labelCls}>Semester</label>
            <select className={inputCls} value={form.semester} onChange={(e) => set('semester', e.target.value)}>
              {['1st', '2nd', '3rd', '4th', '5th', '6th', '7th', '8th', '9th', '10th'].map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelCls}>Section</label>
              <input className={inputCls} value={form.section} onChange={(e) => set('section', e.target.value)} />
            </div>
            <div>
              <label className={labelCls}>Batch</label>
              <input className={inputCls} value={form.batch} onChange={(e) => set('batch', e.target.value)} />
            </div>
          </div>
          <div>
            <label className={labelCls}>Session</label>
            <div className="flex gap-2">
              <select className={inputCls} value={form.sessionTerm} onChange={(e) => set('sessionTerm', e.target.value)}>
                {['Spring', 'Fall'].map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </select>
              <select className={inputCls} value={form.sessionYear} onChange={(e) => set('sessionYear', e.target.value)}>
                {Array.from({ length: 12 }, (_, i) => String(new Date().getFullYear() - 3 + i)).map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </select>
            </div>
          </div>
          <div>
            <label className={labelCls}>Group (if any)</label>
            <input className={inputCls} value={form.group} onChange={(e) => set('group', e.target.value)} />
          </div>
          {note && <p className="col-span-2 rounded-lg bg-sky-50 px-3 py-2 text-sm font-medium text-ustc-deep">{note}</p>}
          <button className="col-span-2 rounded-lg bg-ustc-green py-2.5 font-bold text-white transition hover:bg-ustc-deep">Save profile</button>
        </form>
      </div>
    </main>
  );
}
