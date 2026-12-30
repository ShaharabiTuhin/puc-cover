import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { apiGet } from '../lib/api';

const DOC_TYPES = [
  { type: 'assignment', title: 'Assignment Cover', text: 'Course code, title and assignment number — with your teacher auto-suggested and the Total-15 remarks table.' },
  { type: 'lab-report', title: 'Lab Report Cover', text: 'The real Premier lab format: report number and title, performance and due dates, and the remarks table.' },
  { type: 'lab-index', title: 'Lab Index Page', text: 'A full index table of experiments with dates and page numbers, ready for your lab file.' },
  { type: 'group-project', title: 'Group Project Cover', text: 'For team work — project title plus a full table of group members with ID and section.' },
  { type: 'proposal', title: 'Proposal Cover', text: 'Project, thesis or research proposal — heading, proposal title and your team members with IDs.' },
];

const FAQS = [
  { q: 'Is it really free?', a: 'Yes — completely free for Premier University students. Create, download and merge as many covers as you need.' },
  { q: 'Do I need to create an account?', a: 'No. Guest mode works fully — fill in the form, watch the live A4 preview and download. An account only saves your covers and drafts and auto-fills your details on every cover.' },
  { q: 'Can I merge my assignment PDF with the cover?', a: 'Yes. Attach your assignment PDF in the builder and download one combined file — cover first, then your assignment. The file is merged in your browser and is never stored anywhere.' },
  { q: "What if my course or teacher isn't listed?", a: "Just type the name manually — nothing is locked. You can also use the 'Teacher not listed?' AI search in the builder, or send a request from the Suggestions page and the admin will verify and add it." },
  { q: 'Will the cover print correctly on A4?', a: 'Yes. The cover is generated at exact A4 size (210 × 297 mm) in the real Premier University format. Print the downloaded PDF at 100% scale for a perfect fit.' },
  { q: 'Where does the teacher/course data come from?', a: 'From the Premier University official website (puc.ac.bd). The lists are kept up to date by the admin, with AI verification against the official site — additions and corrections only, nothing is deleted.' },
];

const STEPS = [
  { n: '1', title: 'Pick a document type', text: 'Assignment, lab report, lab index, group project or proposal — all in the real Premier University format.' },
  { n: '2', title: 'Fill in your details', text: 'Choose your department and the course and teacher lists suggest themselves. Your name, ID and contact stay saved in your profile.' },
  { n: '3', title: 'Download & print', text: 'One click gives you a print-ready A4 PDF or JPG — or merge the cover with your assignment PDF into a single file.' },
];

const GALLERY = [
  { src: '/campus-courtyard.jpg', label: 'GEC Campus' },
  { src: '/campus-building-blue.jpg', label: 'Wasa Campus' },
  { src: '/campus-building-main.jpg', label: 'Hazari Lane, Kotwali Campus' },
];

// Frosted-glass panel used across the page.
const glass = 'rounded-3xl border border-white/25 bg-white/10 shadow-[0_18px_50px_rgba(3,10,35,0.35)] backdrop-blur-xl';

export default function Landing() {
  const [stats, setStats] = useState(null);

  useEffect(() => {
    apiGet('/api/stats').then(setStats).catch(() => {});
  }, []);

  return (
    <main>
      {/* Hero — convocation photo under a navy wash, glass content panel */}
      <section className="relative overflow-hidden bg-ustc-navy text-white">
        <img
          src="/campus-convocation.jpg"
          alt="Premier University convocation"
          className="absolute inset-0 h-full w-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#081230]/95 via-[#0d1b3e]/85 to-[#1e3a8a]/60" />
        <div className="relative mx-auto grid max-w-7xl items-center gap-10 px-4 py-16 lg:grid-cols-[1.15fr_0.85fr]">
          <div className={`${glass} p-7 sm:p-9`}>
            <p className="mb-3 inline-block rounded-full border border-sky-300/40 px-3 py-1 text-xs font-semibold tracking-widest text-sky-200 uppercase">
              GEC Circle · O.R. Nizam Road · Chattogram
            </p>
            <h1 className="font-display text-4xl leading-tight font-bold sm:text-5xl">
              Create professional <span className="text-sky-300">Premier University</span> cover pages in seconds
            </h1>
            <p className="mt-4 max-w-xl text-base leading-relaxed text-sky-50/90">
              Assignment covers, lab reports and lab index pages for Premier University, Chattogram — with the
              real department, course and teacher lists built in, a live A4 preview and instant PDF download.
              No watermark, free forever.
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Link to="/create" className="rounded-lg bg-ustc-green px-6 py-3 font-bold text-white shadow-lg shadow-blue-950/40 transition hover:bg-ustc-deep">
                Create your cover — it's free
              </Link>
              <Link to="/create?type=lab-report" className="rounded-lg border border-white/40 bg-white/10 px-6 py-3 font-semibold text-white backdrop-blur transition hover:bg-white/20">
                Make a lab report cover
              </Link>
            </div>
            {stats && (
              <dl className="mt-9 grid max-w-md grid-cols-3 gap-3 text-center">
                {[
                  [stats.teachers, 'Teachers listed'],
                  [stats.courses, 'Courses listed'],
                  [stats.departments, 'Departments'],
                ].map(([v, l]) => (
                  <div key={l} className="rounded-2xl border border-white/20 bg-white/10 px-2 py-3 backdrop-blur">
                    <dt className="sr-only">{l}</dt>
                    <dd className="text-2xl font-bold text-sky-300">{v}+</dd>
                    <dd className="text-xs text-sky-50/75">{l}</dd>
                  </div>
                ))}
              </dl>
            )}
          </div>
          <div className="hidden justify-center lg:flex">
            <div className={`${glass} rotate-2 p-3`}>
              <img src="/puc-logo.png" alt="Premier University crest" className="h-72 w-auto rounded-2xl bg-white p-2" />
              <p className="mt-3 pb-1 text-center font-display text-sm font-bold tracking-wide text-white uppercase">
                Premier University
              </p>
              <p className="pb-1 text-center text-xs text-sky-100/80 italic">Center of Excellence for Quality Learning</p>
            </div>
          </div>
        </div>
      </section>

      {/* Document types — glass cards on a deep navy band */}
      <section className="relative overflow-hidden bg-gradient-to-b from-ustc-navy via-[#122a5e] to-ustc-navy">
        <div className="mx-auto max-w-7xl px-4 py-14">
          <h2 className="font-display text-3xl font-bold text-white">What can you make?</h2>
          <p className="mt-2 text-sky-100/75">Five document types — every one follows the real Premier University cover format.</p>
          <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
            {DOC_TYPES.map((d) => (
              <Link
                key={d.type}
                to={`/create?type=${d.type}`}
                className="card-stagger group rounded-3xl border border-white/20 bg-white/10 p-5 shadow-lg backdrop-blur-xl transition hover:-translate-y-1 hover:bg-white/15 hover:shadow-2xl"
              >
                <div className="mb-3 flex h-24 items-start justify-between rounded-2xl border border-white/15 bg-white/10 p-3">
                  <img src="/puc-logo.png" alt="" className="h-16 w-auto rounded-lg bg-white/90 p-0.5" />
                  <span className="font-display text-xs font-bold tracking-widest text-sky-200 uppercase">{d.type.replace('-', ' ')}</span>
                </div>
                <h3 className="font-display text-lg font-bold text-white">{d.title}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-sky-50/80">{d.text}</p>
                <span className="mt-3 inline-block text-sm font-semibold text-sky-300">Start now →</span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Campus gallery */}
      <section className="mx-auto max-w-7xl px-4 py-14">
        <h2 className="font-display text-3xl font-bold text-ustc-navy">Our campus</h2>
        <p className="mt-2 text-slate-600">Premier University, in the heart of Chattogram.</p>
        <div className="mt-8 grid gap-5 md:grid-cols-3">
          {GALLERY.map((g) => (
            <figure key={g.src} className="group relative overflow-hidden rounded-3xl shadow-md ring-1 ring-slate-900/10">
              <img src={g.src} alt={g.label} loading="lazy" decoding="async" width="800" height="224" className="aspect-[25/7] h-56 w-full object-cover transition duration-500 group-hover:scale-105" />
              <figcaption className="absolute inset-x-3 bottom-3 rounded-2xl border border-white/30 bg-slate-950/35 px-4 py-2.5 text-sm font-semibold text-white backdrop-blur-md">
                {g.label}
              </figcaption>
            </figure>
          ))}
        </div>
      </section>

      {/* How it works */}
      <section className="bg-ustc-cream">
        <div className="mx-auto max-w-7xl px-4 py-14">
          <h2 className="font-display text-3xl font-bold text-ustc-navy">How it works</h2>
          <div className="mt-8 grid gap-5 md:grid-cols-3">
            {STEPS.map((s) => (
              <div key={s.n} className="rounded-3xl border border-white/60 bg-white/70 p-6 shadow-sm ring-1 ring-blue-950/5 backdrop-blur">
                <span className="flex h-10 w-10 items-center justify-center rounded-full bg-ustc-green font-display text-lg font-bold text-white">
                  {s.n}
                </span>
                <h3 className="mt-4 font-display text-lg font-bold text-ustc-navy">{s.title}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-600">{s.text}</p>
              </div>
            ))}
          </div>
          <div className="relative mt-10 overflow-hidden rounded-3xl text-center text-white shadow-xl">
            <img src="/campus-courtyard.jpg" alt="" className="absolute inset-0 h-full w-full object-cover" />
            <div className="absolute inset-0 bg-ustc-navy/80" />
            <div className="relative px-6 py-10">
              <h3 className="font-display text-2xl font-bold">Ready to create your perfect cover?</h3>
              <p className="mx-auto mt-2 max-w-lg text-sm text-sky-50/85">
                Guest mode works right away. Create a free account to save your details once and reuse them on every cover.
              </p>
              <Link to="/create" className="mt-5 inline-block rounded-lg bg-ustc-green px-6 py-3 font-bold text-white transition hover:bg-ustc-deep">
                Open the cover builder
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section className="mx-auto max-w-4xl px-4 py-14">
        <h2 className="font-display text-3xl font-bold text-ustc-navy">Frequently asked questions</h2>
        <div className="mt-8 space-y-3">
          {FAQS.map((f) => (
            <details key={f.q} className="group rounded-2xl border border-slate-200 bg-white px-5 py-4 shadow-sm">
              <summary className="cursor-pointer list-none font-display text-base font-bold text-ustc-navy marker:hidden [&::-webkit-details-marker]:hidden">
                <span className="flex items-center justify-between gap-3">
                  {f.q}
                  <span className="text-ustc-deep transition group-open:rotate-45">+</span>
                </span>
              </summary>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">{f.a}</p>
            </details>
          ))}
        </div>
      </section>
    </main>
  );
}
