import { useEffect, useState } from 'react';
import { apiDelete, apiGet, apiPost, apiPut } from '../lib/api';

const inputCls = 'w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-ustc-green focus:ring-2 focus:ring-ustc-green/25';
const btnCls = 'rounded-lg bg-ustc-green px-4 py-2 text-sm font-bold text-white hover:bg-ustc-deep disabled:opacity-50';
const ghostCls = 'rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50';

const TABS = ['Overview', 'Teachers', 'Courses', 'Departments', 'Broadcasts', 'Users', 'Requests'];

export default function Admin() {
  const [tab, setTab] = useState('Overview');
  const [stats, setStats] = useState(null);
  const [departments, setDepartments] = useState([]);
  const [teachers, setTeachers] = useState([]);
  const [courses, setCourses] = useState([]);
  const [broadcasts, setBroadcasts] = useState([]);
  const [users, setUsers] = useState([]);
  const [requests, setRequests] = useState([]);
  const [teacherQuery, setTeacherQuery] = useState('');
  const [courseQuery, setCourseQuery] = useState('');
  const [deptQuery, setDeptQuery] = useState('');
  const [broadcastQuery, setBroadcastQuery] = useState('');
  const [userQuery, setUserQuery] = useState('');
  const [requestQuery, setRequestQuery] = useState('');
  const [teacherForm, setTeacherForm] = useState({ name: '', designation: '', department: 'CSE', email: '' });
  const [editingTeacher, setEditingTeacher] = useState(null);
  const [courseForm, setCourseForm] = useState({ code: '', title: '', department: 'CSE' });
  const [courseDept, setCourseDept] = useState('CSE');
  const [deptForm, setDeptForm] = useState({ code: '', name: '', short: '' });
  const [broadcastForm, setBroadcastForm] = useState({ title: '', message: '', type: 'info' });
  const [note, setNote] = useState('');
  const [aiDept, setAiDept] = useState('CSE');
  const [aiBusyKind, setAiBusyKind] = useState('');
  const [aiResult, setAiResult] = useState('');
  const [aiNoteBusy, setAiNoteBusy] = useState(false);
  const [dupKind, setDupKind] = useState('');
  const [dupGroups, setDupGroups] = useState(null);
  const [dupBusy, setDupBusy] = useState(false);

  const loadAll = () => {
    apiGet('/api/admin/stats').then(setStats).catch(() => {});
    apiGet('/api/departments').then(setDepartments).catch(() => {});
    apiGet('/api/teachers').then(setTeachers).catch(() => {});
    apiGet('/api/courses').then(setCourses).catch(() => {});
    apiGet('/api/admin/broadcasts').then(setBroadcasts).catch(() => {});
    apiGet('/api/admin/users').then(setUsers).catch(() => {});
    apiGet('/api/admin/requests').then(setRequests).catch(() => {});
  };
  useEffect(loadAll, []);

  const flash = (msg) => {
    setNote(msg);
    setTimeout(() => setNote(''), 2600);
  };

  const saveTeacher = async () => {
    try {
      if (editingTeacher) await apiPut(`/api/admin/teachers/${editingTeacher}`, teacherForm);
      else await apiPost('/api/admin/teachers', teacherForm);
      setTeacherForm({ name: '', designation: '', department: 'CSE', email: '' });
      setEditingTeacher(null);
      loadAll();
      flash('Teacher saved.');
    } catch (e) {
      flash(e.message);
    }
  };

  const saveCourse = async () => {
    try {
      await apiPost('/api/admin/courses', courseForm);
      setCourseForm({ code: '', title: '', department: courseForm.department });
      loadAll();
      flash('Course added.');
    } catch (e) {
      flash(e.message);
    }
  };

  const saveDept = async () => {
    try {
      await apiPost('/api/admin/departments', deptForm);
      setDeptForm({ code: '', name: '', short: '' });
      loadAll();
      flash('Department added.');
    } catch (e) {
      flash(e.message);
    }
  };

  const saveBroadcast = async () => {
    try {
      await apiPost('/api/admin/broadcasts', broadcastForm);
      setBroadcastForm({ title: '', message: '', type: 'info' });
      loadAll();
      flash('Broadcast published.');
    } catch (e) {
      flash(e.message);
    }
  };

  // AI writes a polished title + message from the admin's rough note; the
  // result only fills the form — publishing stays a manual decision.
  const generateBroadcast = async () => {
    const roughNote = broadcastForm.message.trim() || broadcastForm.title.trim();
    if (!roughNote) {
      flash('Write a rough note in the message box first, then generate.');
      return;
    }
    setAiNoteBusy(true);
    try {
      const res = await apiPost('/api/admin/ai/notification', { note: roughNote });
      setBroadcastForm((f) => ({ ...f, title: res.title, message: res.message }));
      flash('AI draft ready — review it, then publish.');
    } catch (e) {
      flash(e.message);
    } finally {
      setAiNoteBusy(false);
    }
  };

  // AI data update: Gemini searches puc.ac.bd and the server merges
  // add/update only — nothing is ever deleted.
  const aiRefresh = async (kind) => {
    setAiBusyKind(kind);
    setAiResult('');
    try {
      const r = await apiPost('/api/admin/ai/refresh', { department: aiDept, kind });
      setAiResult(
        `${kind === 'teachers' ? 'Teachers' : 'Courses'} (${aiDept}): ${r.added} added, ${r.updated} updated, ${r.unchanged} unchanged, ${r.total} total.`,
      );
      loadAll();
    } catch (e) {
      setAiResult(e.message);
    } finally {
      setAiBusyKind('');
    }
  };

// Duplicate check: the server groups likely duplicates (same department,
  // similar name/code). Nothing is removed until the admin chooses.
  const checkDuplicates = async (kind) => {
    setDupBusy(true);
    setDupKind(kind);
    setDupGroups(null);
    try {
      const r = await apiPost('/api/admin/duplicates', { kind });
      setDupGroups(r.groups);
      if (!r.groups.length) flash(`No duplicate ${kind} found.`);
    } catch (e) {
      flash(e.message);
    } finally {
      setDupBusy(false);
    }
  };

  const removeDuplicateEntry = async (groupIdx, entry) => {
    const label = dupKind === 'teachers' ? entry.name : `${entry.code} — ${entry.title}`;
    if (!window.confirm(`Remove "${label}" (${entry.department})? This cannot be undone.`)) return;
    try {
      await apiDelete(`/api/admin/${dupKind}/${entry.id}`);
      setDupGroups((gs) =>
        gs
          .map((g, i) => (i === groupIdx ? { ...g, entries: g.entries.filter((e) => e.id !== entry.id) } : g))
          .filter((g) => g.entries.length > 1),
      );
      loadAll();
      flash('Removed.');
    } catch (e) {
      flash(e.message);
    }
  };

  const removeDuplicateGroup = async (groupIdx) => {
    const group = dupGroups[groupIdx];
    if (!window.confirm(`Remove ALL ${group.entries.length} entries in this group? This cannot be undone.`)) return;
    try {
      for (const entry of group.entries) {
        // eslint-disable-next-line no-await-in-loop
        await apiDelete(`/api/admin/${dupKind}/${entry.id}`);
      }
      setDupGroups((gs) => gs.filter((_, i) => i !== groupIdx));
      loadAll();
      flash('Group removed.');
    } catch (e) {
      flash(e.message);
    }
  };

  const resetUserPassword = async (u) => {
    if (!window.confirm(`Reset the password for ${u.name} (${u.email})? A temporary password will be generated.`)) return;
    try {
      const r = await apiPost(`/api/admin/users/${u.id}/reset-password`, {});
      window.prompt(`Temporary password for ${r.email} — copy it and send it to the student. It will not be shown again:`, r.tempPassword);
    } catch (e) {
      flash(e.message);
    }
  };

  const keepDuplicateGroup = (groupIdx) => {
    setDupGroups((gs) => gs.filter((_, i) => i !== groupIdx));
  };

  const setRequestStatus = async (id, status) => {
    try {
      const updated = await apiPut(`/api/admin/requests/${id}`, { status });
      setRequests((rs) => rs.map((r) => (r.id === id ? updated : r)));
    } catch (e) {
      flash(e.message);
    }
  };

  const deptOptions = departments.map((d) => (
    <option key={d.code} value={d.code}>
      {d.name}
    </option>
  ));
  // Token search: every typed word must appear somewhere in the fields.
  const matches = (query, fields) => {
    const words = query.toLowerCase().split(/\s+/).filter(Boolean);
    if (!words.length) return true;
    const hay = fields.filter(Boolean).join(' ').toLowerCase();
    return words.every((w) => hay.includes(w));
  };
  const shownTeachers = teachers.filter((t) => matches(teacherQuery, [t.name, t.designation, t.department, t.email]));
  const shownCourses = courseQuery.trim()
    ? courses.filter((c) => matches(courseQuery, [c.code, c.title, c.department]))
    : courses.filter((c) => c.department === courseDept);
  const shownDepartments = departments.filter((d) => matches(deptQuery, [d.code, d.name, d.short]));
  const shownBroadcasts = broadcasts.filter((b) => matches(broadcastQuery, [b.title, b.message, b.type]));
  const shownUsers = users.filter((u) => matches(userQuery, [u.name, u.email, u.department, u.studentId, u.rollNo, u.contactNo, u.role]));
  const shownRequests = requests.filter((r) => matches(requestQuery, [r.name, r.email, r.message, r.type, r.status]));

  return (
    <main className="mx-auto max-w-7xl px-4 py-10">
      <h1 className="font-display text-3xl font-bold text-ustc-navy">Admin panel</h1>
      <p className="mt-1 text-sm text-slate-600">Manage the teacher and course lists students see, publish notices, and look after accounts.</p>
      {note && <p className="mt-4 w-fit rounded-lg bg-emerald-50 px-3 py-2 text-sm font-medium text-ustc-deep">{note}</p>}

      <div className="mt-6 flex flex-wrap gap-2">
        {TABS.map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`rounded-full px-4 py-2 text-sm font-semibold ${tab === t ? 'bg-ustc-navy text-white' : 'border border-slate-300 bg-white text-slate-700 hover:border-ustc-green'}`}
          >
            {t}
          </button>
        ))}
      </div>

      {tab === 'Overview' && (
        <>
          {stats && (
            <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
              {[
                ['Registered users', stats.users],
                ['Saved covers', stats.covers],
                ['Downloads', stats.downloads],
                ['Teachers', stats.teachers],
                ['Courses', stats.courses],
                ['Active broadcasts', broadcasts.filter((b) => b.isActive).length],
              ].map(([label, v]) => (
                <div key={label} className="rounded-2xl border border-slate-200 bg-white p-5 text-center shadow-sm">
                  <p className="text-3xl font-bold text-ustc-deep">{v}</p>
                  <p className="mt-1 text-xs font-semibold tracking-wide text-slate-500 uppercase">{label}</p>
                </div>
              ))}
            </div>
          )}
          <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <h3 className="font-display text-lg font-bold text-ustc-navy">AI data update</h3>
            <p className="mt-1 text-xs text-slate-500">
              AI searches the official website (puc.ac.bd) and merges what it verifies. Add/update only — nothing is ever deleted. Needs GEMINI_API_KEY on the server.
            </p>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <select className="w-full max-w-xs rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-ustc-green focus:ring-2 focus:ring-ustc-green/25" value={aiDept} onChange={(e) => setAiDept(e.target.value)}>
                {deptOptions}
              </select>
              <button className={btnCls} disabled={!!aiBusyKind} onClick={() => aiRefresh('teachers')}>
                {aiBusyKind === 'teachers' ? 'AI is searching…' : 'AI refresh teachers'}
              </button>
              <button className={btnCls} disabled={!!aiBusyKind} onClick={() => aiRefresh('courses')}>
                {aiBusyKind === 'courses' ? 'AI is searching…' : 'AI refresh courses'}
              </button>
            </div>
            {aiResult && <p className="mt-3 rounded-lg bg-sky-50 px-3 py-2 text-sm font-medium text-ustc-deep">{aiResult}</p>}
          </div>

          <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <h3 className="font-display text-lg font-bold text-ustc-navy">Duplicate check</h3>
            <p className="mt-1 text-xs text-slate-500">
              Finds likely duplicates in the same department (similar teacher names, or course code/title) — for example entries added twice by AI refresh with a name variation. Nothing is removed until you choose: keep both, remove one, or remove all.
            </p>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <button className={btnCls} disabled={dupBusy} onClick={() => checkDuplicates('teachers')}>
                {dupBusy && dupKind === 'teachers' ? 'Checking…' : 'Check duplicate teachers'}
              </button>
              <button className={btnCls} disabled={dupBusy} onClick={() => checkDuplicates('courses')}>
                {dupBusy && dupKind === 'courses' ? 'Checking…' : 'Check duplicate courses'}
              </button>
            </div>
            {dupGroups && dupGroups.length === 0 && (
              <p className="mt-3 rounded-lg bg-emerald-50 px-3 py-2 text-sm font-medium text-ustc-deep">
                No duplicate {dupKind} found. Everything looks clean.
              </p>
            )}
            {dupGroups && dupGroups.length > 0 && (
              <div className="mt-4 space-y-4">
                <p className="text-sm font-semibold text-ustc-navy">
                  {dupGroups.length} possible duplicate group{dupGroups.length > 1 ? 's' : ''} ({dupKind})
                </p>
                {dupGroups.map((group, gi) => (
                  <div key={gi} className="rounded-xl border border-amber-200 bg-amber-50/60 p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-xs font-bold tracking-wide text-amber-700 uppercase">
                        {group.department} · {group.entries.length} similar entries
                      </p>
                      <div className="flex gap-2">
                        <button className={ghostCls} onClick={() => keepDuplicateGroup(gi)}>
                          Keep both
                        </button>
                        <button
                          className="rounded-lg border border-red-300 px-3 py-1.5 text-xs font-semibold text-red-600 hover:bg-red-50"
                          onClick={() => removeDuplicateGroup(gi)}
                        >
                          Remove all
                        </button>
                      </div>
                    </div>
                    <ul className="mt-3 divide-y divide-amber-100">
                      {group.entries.map((entry) => (
                        <li key={entry.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
                          <span className="text-sm text-slate-700">
                            {dupKind === 'teachers' ? (
                              <>
                                <strong>{entry.name}</strong>
                                {entry.designation ? ` — ${entry.designation}` : ''}
                                {entry.email ? ` · ${entry.email}` : ''}
                              </>
                            ) : (
                              <>
                                <strong>{entry.code}</strong> — {entry.title}
                              </>
                            )}
                          </span>
                          <button
                            className="rounded-lg border border-red-300 px-3 py-1.5 text-xs font-semibold text-red-600 hover:bg-red-50"
                            onClick={() => removeDuplicateEntry(gi, entry)}
                          >
                            Remove this one
                          </button>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            )}
          </div>
        </>
      )}

      {tab === 'Teachers' && (
        <div className="mt-6 grid gap-6 lg:grid-cols-[340px_1fr]">
          <div className="h-fit rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <h3 className="font-display text-lg font-bold text-ustc-navy">{editingTeacher ? 'Edit teacher' : 'Add teacher'}</h3>
            <div className="mt-3 space-y-3">
              <input className={inputCls} placeholder="Full name" value={teacherForm.name} onChange={(e) => setTeacherForm({ ...teacherForm, name: e.target.value })} />
              <input className={inputCls} placeholder="Designation (e.g. Assistant Professor)" value={teacherForm.designation} onChange={(e) => setTeacherForm({ ...teacherForm, designation: e.target.value })} />
              <select className={inputCls} value={teacherForm.department} onChange={(e) => setTeacherForm({ ...teacherForm, department: e.target.value })}>
                {deptOptions}
              </select>
              <input className={inputCls} placeholder="Email (optional)" value={teacherForm.email} onChange={(e) => setTeacherForm({ ...teacherForm, email: e.target.value })} />
              <div className="flex gap-2">
                <button className={btnCls} onClick={saveTeacher}>
                  {editingTeacher ? 'Save changes' : 'Add teacher'}
                </button>
                {editingTeacher && (
                  <button
                    className={ghostCls}
                    onClick={() => {
                      setEditingTeacher(null);
                      setTeacherForm({ name: '', designation: '', department: 'CSE', email: '' });
                    }}
                  >
                    Cancel
                  </button>
                )}
              </div>
            </div>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <input className={inputCls} placeholder="Search teachers by name, designation, department…" value={teacherQuery} onChange={(e) => setTeacherQuery(e.target.value)} />
            <ul className="mt-3 max-h-[560px] divide-y divide-slate-100 overflow-auto">
              {shownTeachers.map((t) => (
                <li key={t.id} className="flex items-center gap-3 py-2.5">
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-slate-800">{t.name}</p>
                    <p className="truncate text-xs text-slate-500">
                      {t.designation || '—'} · {t.department}
                      {t.email ? ` · ${t.email}` : ''}
                    </p>
                  </div>
                  <button
                    className={ghostCls}
                    onClick={() => {
                      setEditingTeacher(t.id);
                      setTeacherForm({ name: t.name, designation: t.designation || '', department: t.department, email: t.email || '' });
                    }}
                  >
                    Edit
                  </button>
                  <button
                    className="rounded-lg border border-red-200 px-3 py-1.5 text-xs font-semibold text-red-600 hover:bg-red-50"
                    onClick={async () => {
                      await apiDelete(`/api/admin/teachers/${t.id}`);
                      loadAll();
                    }}
                  >
                    Delete
                  </button>
                </li>
              ))}
              {shownTeachers.length === 0 && <li className="py-6 text-center text-sm text-slate-500">No teachers match.</li>}
            </ul>
          </div>
        </div>
      )}

      {tab === 'Courses' && (
        <div className="mt-6 grid gap-6 lg:grid-cols-[340px_1fr]">
          <div className="h-fit rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <h3 className="font-display text-lg font-bold text-ustc-navy">Add course</h3>
            <div className="mt-3 space-y-3">
              <input className={inputCls} placeholder="Course code (e.g. CSE 116)" value={courseForm.code} onChange={(e) => setCourseForm({ ...courseForm, code: e.target.value })} />
              <input className={inputCls} placeholder="Course title" value={courseForm.title} onChange={(e) => setCourseForm({ ...courseForm, title: e.target.value })} />
              <select className={inputCls} value={courseForm.department} onChange={(e) => setCourseForm({ ...courseForm, department: e.target.value })}>
                {deptOptions}
              </select>
              <button className={btnCls} onClick={saveCourse}>
                Add course
              </button>
            </div>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <input className={inputCls} placeholder="Search courses by code or title (all departments)…" value={courseQuery} onChange={(e) => setCourseQuery(e.target.value)} />
            {!courseQuery.trim() && (
              <select className={`${inputCls} mt-3`} value={courseDept} onChange={(e) => setCourseDept(e.target.value)}>
                {deptOptions}
              </select>
            )}
            <ul className="mt-3 max-h-[560px] divide-y divide-slate-100 overflow-auto">
              {shownCourses.map((c) => (
                <li key={c.id} className="flex items-center gap-3 py-2">
                  <p className="flex-1 text-sm">
                    <strong className="text-ustc-deep">{c.code}</strong> — {c.title}
                  </p>
                  <button
                    className="rounded-lg border border-red-200 px-3 py-1 text-xs font-semibold text-red-600 hover:bg-red-50"
                    onClick={async () => {
                      await apiDelete(`/api/admin/courses/${c.id}`);
                      loadAll();
                    }}
                  >
                    Delete
                  </button>
                </li>
              ))}
              {shownCourses.length === 0 && <li className="py-6 text-center text-sm text-slate-500">No courses match.</li>}
            </ul>
          </div>
        </div>
      )}

      {tab === 'Departments' && (
        <div className="mt-6 grid gap-6 lg:grid-cols-[340px_1fr]">
          <div className="h-fit rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <h3 className="font-display text-lg font-bold text-ustc-navy">Add department</h3>
            <div className="mt-3 space-y-3">
              <input className={inputCls} placeholder="Code (e.g. CSE)" value={deptForm.code} onChange={(e) => setDeptForm({ ...deptForm, code: e.target.value })} />
              <input className={inputCls} placeholder="Full name" value={deptForm.name} onChange={(e) => setDeptForm({ ...deptForm, name: e.target.value })} />
              <input className={inputCls} placeholder="Short form (e.g. Dept. of CSE)" value={deptForm.short} onChange={(e) => setDeptForm({ ...deptForm, short: e.target.value })} />
              <button className={btnCls} onClick={saveDept}>
                Add department
              </button>
            </div>
          </div>
          <div className="h-fit rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <input className={inputCls} placeholder="Search departments by name or code…" value={deptQuery} onChange={(e) => setDeptQuery(e.target.value)} />
            <ul className="mt-2 divide-y divide-slate-100">
            {shownDepartments.map((d) => (
              <li key={d.code} className="py-3">
                <p className="text-sm font-semibold text-slate-800">
                  {d.name} <span className="ml-1 rounded bg-emerald-50 px-1.5 py-0.5 text-xs font-bold text-ustc-deep">{d.code}</span>
                </p>
                <p className="text-xs text-slate-500">{d.short}</p>
              </li>
            ))}
            {shownDepartments.length === 0 && <li className="py-6 text-center text-sm text-slate-500">No departments match.</li>}
            </ul>
          </div>
        </div>
      )}

      {tab === 'Broadcasts' && (
        <div className="mt-6 grid gap-6 lg:grid-cols-[340px_1fr]">
          <div className="h-fit rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <h3 className="font-display text-lg font-bold text-ustc-navy">New broadcast</h3>
            <p className="mt-1 text-xs text-slate-500">Active broadcasts appear as a banner on the home page for every visitor.</p>
            <div className="mt-3 space-y-3">
              <input className={inputCls} placeholder="Title" value={broadcastForm.title} onChange={(e) => setBroadcastForm({ ...broadcastForm, title: e.target.value })} />
              <textarea className={inputCls} rows={3} placeholder="Message" value={broadcastForm.message} onChange={(e) => setBroadcastForm({ ...broadcastForm, message: e.target.value })} />
              <select className={inputCls} value={broadcastForm.type} onChange={(e) => setBroadcastForm({ ...broadcastForm, type: e.target.value })}>
                <option value="info">Info (blue)</option>
                <option value="success">Success (green)</option>
                <option value="warning">Warning (amber)</option>
              </select>
              <div className="flex flex-wrap gap-2">
                <button className={btnCls} onClick={saveBroadcast}>
                  Publish broadcast
                </button>
                <button
                  className="rounded-lg border border-ustc-deep px-4 py-2 text-sm font-bold text-ustc-deep hover:bg-sky-50 disabled:opacity-50"
                  disabled={aiNoteBusy}
                  onClick={generateBroadcast}
                >
                  {aiNoteBusy ? 'Generating…' : 'Generate with AI'}
                </button>
              </div>
              <p className="text-xs text-slate-500">
                Tip: write a rough note in the message box, then "Generate with AI" polishes it into a title + message for you to review before publishing.
              </p>
            </div>
          </div>
          <ul className="h-fit space-y-3">
            <li className="list-none">
              <input className={inputCls} placeholder="Search broadcasts by title or message…" value={broadcastQuery} onChange={(e) => setBroadcastQuery(e.target.value)} />
            </li>
            {shownBroadcasts.map((b) => (
              <li key={b.id} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                <div className="flex items-center justify-between gap-3">
                  <p className="font-semibold text-slate-800">{b.title}</p>
                  <span className={`rounded-full px-2 py-0.5 text-xs font-bold ${b.isActive ? 'bg-emerald-50 text-ustc-deep' : 'bg-slate-100 text-slate-500'}`}>
                    {b.isActive ? 'Active' : 'Inactive'}
                  </span>
                </div>
                <p className="mt-1 text-sm text-slate-600">{b.message}</p>
                <div className="mt-3 flex gap-2">
                  <button
                    className={ghostCls}
                    onClick={async () => {
                      await apiPut(`/api/admin/broadcasts/${b.id}`, { isActive: !b.isActive });
                      loadAll();
                    }}
                  >
                    {b.isActive ? 'Deactivate' : 'Activate'}
                  </button>
                  <button
                    className="rounded-lg border border-red-200 px-3 py-1.5 text-xs font-semibold text-red-600 hover:bg-red-50"
                    onClick={async () => {
                      await apiDelete(`/api/admin/broadcasts/${b.id}`);
                      loadAll();
                    }}
                  >
                    Delete
                  </button>
                </div>
              </li>
            ))}
            {shownBroadcasts.length === 0 && <li className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500">No broadcasts match.</li>}
          </ul>
        </div>
      )}

      {tab === 'Users' && (
        <div className="mt-6">
          <input className={`${inputCls} mb-3 max-w-md`} placeholder="Search users by name, email, department, ID…" value={userQuery} onChange={(e) => setUserQuery(e.target.value)} />
        <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
          <table className="w-full min-w-[560px] text-left text-sm">
            <thead className="bg-slate-50 text-xs tracking-wide text-slate-500 uppercase">
              <tr>
                <th className="px-4 py-3">Name</th>
                <th className="px-4 py-3">Email</th>
                <th className="px-4 py-3">Department</th>
                <th className="px-4 py-3">ID / Roll</th>
                <th className="px-4 py-3">Role</th>
                <th className="px-4 py-3">Password</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {shownUsers.map((u) => (
                <tr key={u.id}>
                  <td className="px-4 py-2.5 font-medium">{u.name}</td>
                  <td className="px-4 py-2.5 text-slate-600">{u.email}</td>
                  <td className="px-4 py-2.5 text-slate-600">{u.department || '—'}</td>
                  <td className="px-4 py-2.5 text-slate-600">
                    {u.studentId || '—'} / {u.contactNo || '—'}
                  </td>
                  <td className="px-4 py-2.5">
                    <select
                      className="rounded-md border border-slate-300 px-2 py-1 text-xs font-semibold"
                      value={u.role}
                      onChange={async (e) => {
                        await apiPut(`/api/admin/users/${u.id}/role`, { role: e.target.value });
                        loadAll();
                        flash('Role updated.');
                      }}
                    >
                      <option value="student">student</option>
                      <option value="admin">admin</option>
                    </select>
                  </td>
                  <td className="px-4 py-2.5">
                    <button className={ghostCls} onClick={() => resetUserPassword(u)}>
                      Reset password
                    </button>
                  </td>
                </tr>
              ))}
              {shownUsers.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-slate-500">
                    No users match.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        </div>
      )}

      {tab === 'Requests' && (
        <ul className="mt-6 space-y-3">
          <input className={`${inputCls} max-w-md`} placeholder="Search requests by name, email, type, status…" value={requestQuery} onChange={(e) => setRequestQuery(e.target.value)} />
          {shownRequests.map((request) => (
            <li key={request.id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-bold text-ustc-deep">
                    {request.type === 'update'
                      ? 'Update request'
                      : request.type === 'teacher-add'
                        ? 'Teacher add request'
                        : request.type === 'course-add'
                          ? 'Course add request'
                          : 'Suggestion'}
                  </span>
                  <span
                    className={`rounded-full px-2.5 py-1 text-xs font-bold ${
                      request.status === 'solved'
                        ? 'bg-emerald-50 text-emerald-700'
                        : request.status === 'reviewing'
                          ? 'bg-sky-50 text-sky-700'
                          : 'bg-amber-50 text-amber-700'
                    }`}
                  >
                    {request.status}
                  </span>
                </div>
                <time className="text-xs text-slate-500" dateTime={request.createdAt}>
                  {new Date(request.createdAt).toLocaleString()}
                </time>
              </div>
              <h3 className="mt-3 font-semibold text-slate-800">{request.title}</h3>
              <p className="mt-1 whitespace-pre-wrap break-words text-sm leading-relaxed text-slate-600">{request.details}</p>
              <p className="mt-3 text-xs text-slate-500">
                Submitted by <span className="font-semibold text-slate-700">{request.userName}</span> ({request.userEmail})
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                {request.status === 'pending' && (
                  <button className={ghostCls} onClick={() => setRequestStatus(request.id, 'reviewing')}>
                    Mark reviewing
                  </button>
                )}
                {(request.status === 'pending' || request.status === 'reviewing') && (
                  <button
                    className="rounded-lg border border-emerald-300 px-3 py-1.5 text-xs font-semibold text-emerald-700 hover:bg-emerald-50"
                    onClick={() => setRequestStatus(request.id, 'solved')}
                  >
                    Mark solved
                  </button>
                )}
                {request.status === 'solved' && (
                  <button className={ghostCls} onClick={() => setRequestStatus(request.id, 'pending')}>
                    Reopen
                  </button>
                )}
              </div>
            </li>
          ))}
          {shownRequests.length === 0 && (
            <li className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500">
              No suggestions or update requests yet.
            </li>
          )}
        </ul>
      )}
    </main>
  );
}
