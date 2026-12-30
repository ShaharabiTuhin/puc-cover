import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { apiDelete, apiGet } from '../lib/api';

const TYPE_LABEL = {
  assignment: 'Assignment Cover',
  'lab-report': 'Lab Report Cover',
  'lab-index': 'Lab Index',
  'group-project': 'Group Project Cover',
  proposal: 'Proposal Cover',
};

export default function History() {
  const [covers, setCovers] = useState(null);
  const navigate = useNavigate();

  const load = () => apiGet('/api/covers').then(setCovers).catch(() => setCovers([]));
  useEffect(() => {
    load();
  }, []);

  const remove = async (id) => {
    await apiDelete(`/api/covers/${id}`).catch(() => {});
    load();
  };

  return (
    <main className="mx-auto max-w-5xl px-4 py-10">
      <div className="mb-6 flex items-end justify-between">
        <div>
          <h1 className="font-display text-3xl font-bold text-ustc-navy">My covers</h1>
          <p className="mt-1 text-sm text-slate-600">Your saved covers and drafts. Open one to keep editing or re-download it.</p>
        </div>
        <Link to="/create" className="rounded-lg bg-ustc-green px-4 py-2 text-sm font-bold text-white hover:bg-ustc-deep">
          + New cover
        </Link>
      </div>

      {covers === null && (<div className="grid gap-4 sm:grid-cols-2" aria-label="Loading your covers">{[0,1,2,3].map((i)=>(<div key={i} className="rounded-2xl border border-slate-200 bg-white p-5"><div className="skeleton h-5 w-32" /><div className="skeleton mt-4 h-6 w-3/4" /><div className="skeleton mt-2 h-4 w-1/2" /><div className="skeleton mt-5 h-9 w-36" /></div>))}</div>)}
      {covers?.length === 0 && (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-slate-500">
          Nothing saved yet. Build your first cover and press <strong>Save cover</strong>.<span className="mt-4 block"><Link to="/create" className="toggle-squash inline-block rounded-lg bg-ustc-green px-4 py-2 text-sm font-bold text-white hover:bg-ustc-deep">Create a cover</Link></span>
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        {(covers || []).map((c, i) => (
          <article key={c.id} style={{ '--stagger': Math.min(i, 8) }} className="card-stagger rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-bold text-ustc-deep">{TYPE_LABEL[c.type] || c.type}</span>
              <span className={`rounded-full px-2.5 py-1 text-xs font-bold ${c.status === 'draft' ? 'bg-amber-50 text-amber-700' : 'bg-sky-50 text-sky-700'}`}>
                {c.status}
              </span>
            </div>
            <h3 className="mt-3 font-display text-lg font-bold text-ustc-navy">
              {c.data.courseCode ? `${c.data.courseCode} — ` : ''}
              {c.data.courseTitle || c.data.title || c.data.proposalTitle || 'Untitled cover'}
            </h3>
            <p className="mt-1 text-sm text-slate-600">
              {c.data.teacherName ? `To: ${c.data.teacherName} · ` : ''}
              Saved {new Date(c.createdAt).toLocaleDateString('en-GB')}
            </p>
            <div className="mt-4 flex gap-2">
              <button
                onClick={() => navigate('/create', { state: { coverData: c.data } })}
                className="rounded-lg bg-ustc-navy px-4 py-2 text-sm font-semibold text-white hover:bg-ustc-navy-2"
              >
                Open in builder
              </button>
              <button onClick={() => remove(c.id)} className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-600 hover:border-red-300 hover:text-red-600">
                Delete
              </button>
            </div>
          </article>
        ))}
      </div>
    </main>
  );
}
