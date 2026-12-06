import { Link } from 'react-router-dom';
import LogoLockup from './LogoLockup';

export default function Footer() {
  return (
    <footer className="bg-ustc-navy text-sky-50/80">
      <div className="mx-auto grid max-w-7xl gap-8 px-4 py-10 md:grid-cols-2 lg:grid-cols-4">
        <div>
          <span className="inline-block rounded-md bg-white px-2.5 py-1.5">
            <LogoLockup crestClass="h-12" textClass="text-sm" />
          </span>
          <p className="mt-3 text-sm leading-relaxed">
            A cover page generator for the students of Premier University, Chattogram —
            assignment covers, lab reports, lab index pages and group project covers, ready to print.
          </p>
        </div>
        <div className="text-sm">
          <h4 className="mb-2 font-semibold text-white">Quick links</h4>
          <ul className="space-y-1.5">
            <li><Link className="hover:text-white" to="/create">Create a cover</Link></li>
            <li><Link className="hover:text-white" to="/create?type=lab-report">Lab report cover</Link></li>
            <li><Link className="hover:text-white" to="/create?type=lab-index">Lab index page</Link></li>
            <li><Link className="hover:text-white" to="/register">Create an account</Link></li>
          </ul>
        </div>
        <div className="text-sm">
          <h4 className="mb-2 font-semibold text-white">Campus</h4>
          <p className="leading-relaxed">
            Premier University
            <br />
            541, O.R. Nizam Road, GEC Circle,
            <br />
            Chattogram, Bangladesh
          </p>
        </div>
        <div className="text-sm">
          <h4 className="mb-2 font-semibold text-white">Developer</h4>
          <p className="font-semibold text-white">Gazi Shaharabi Anwar Tuhin</p>
          <p className="mt-1 text-xs">Full-Stack Developer &amp; AI Researcher</p>
          <div className="mt-3 flex flex-wrap gap-x-3 text-xs">
            <a className="hover:text-white" href="https://www.stuhin.tech/" target="_blank" rel="noreferrer">Portfolio</a>
            <a className="hover:text-white" href="https://github.com/ShaharabiTuhin" target="_blank" rel="noreferrer">GitHub</a>
            <a className="hover:text-white" href="https://www.linkedin.com/in/shaharabi/" target="_blank" rel="noreferrer">LinkedIn</a>
          </div>
        </div>
      </div>
      <div className="border-t border-white/10">
        <div className="mx-auto flex max-w-7xl flex-col gap-1 px-4 py-4 text-xs sm:flex-row sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} PUC Cover Page. Developed by Gazi Shaharabi Anwar Tuhin.</p>
          <p className="text-sky-50/60">This is a student project and is not officially affiliated with Premier University.</p>
        </div>
      </div>
    </footer>
  );
}
