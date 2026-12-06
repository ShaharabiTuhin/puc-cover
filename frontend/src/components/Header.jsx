import { Link, NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../lib/auth";
import LogoLockup from "./LogoLockup";

const linkCls = ({ isActive }) =>
  `px-3 py-2 rounded-md text-sm font-medium transition-colors ${
    isActive
      ? "bg-ustc-green text-white"
      : "text-sky-50/90 hover:bg-white/10 hover:text-white"
  }`;

// The site is hosted on both Netlify and Vercel (same backend, same data) —
// the header strip shows both addresses so visitors can switch if one is down.
const MIRRORS = [
  { label: "Netlify", url: "https://puc-cover.netlify.app" },
  { label: "Vercel", url: "https://puc-cover.vercel.app" },
];

export default function Header() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const host = typeof window !== "undefined" ? window.location.hostname : "";
  const path =
    typeof window !== "undefined"
      ? window.location.pathname + window.location.search
      : "/";

  return (
    <header className="sticky top-0 z-40 bg-ustc-navy/90 shadow-lg shadow-black/20 backdrop-blur-md">
      <div className="bg-black/30 px-2 py-1 text-center text-[11px] leading-relaxed text-sky-100/85 sm:text-xs">
        Live on both{" "}
        {MIRRORS.map((m, i) => {
          const isCurrent = host === new URL(m.url).hostname;
          return (
            <span key={m.label}>
              {i > 0 && <span className="mx-1 opacity-50">·</span>}
              {isCurrent ? (
                <span className="font-semibold text-white">
                  {m.url.replace("https://", "")} (you&rsquo;re here)
                </span>
              ) : (
                <a
                  href={m.url + path}
                  className="font-medium underline decoration-dotted underline-offset-2 hover:text-white"
                >
                  {m.url.replace("https://", "")}
                </a>
              )}
            </span>
          );
        })}
        <span className="opacity-75"> — if one is down, use the other</span>
      </div>
      <div className="mx-auto flex max-w-7xl items-center gap-4 px-4 py-2.5">
        <Link to="/" className="flex items-center gap-3">
          <span className="rounded-md bg-white px-2 py-1">
            <LogoLockup crestClass="h-12 sm:h-14" textClass="text-base" />
          </span>
        </Link>
        <nav className="ml-auto hidden items-center gap-1 md:flex">
          <NavLink to="/" className={linkCls} end>
            Home
          </NavLink>
          <NavLink to="/create" className={linkCls}>
            Create Cover
          </NavLink>
          {user && (
            <NavLink to="/history" className={linkCls}>
              My Covers
            </NavLink>
          )}
          {user?.role === "student" && (
            <NavLink to="/requests" className={linkCls}>
              Suggestions
            </NavLink>
          )}
          {user?.role === "admin" && (
            <NavLink to="/admin" className={linkCls}>
              Admin
            </NavLink>
          )}
        </nav>
        <div className="ml-auto flex items-center gap-2 md:ml-0">
          {user ? (
            <>
              <Link
                to="/profile"
                className="hidden max-w-40 truncate text-sm text-sky-50/90 sm:block"
              >
                {user.name}
              </Link>
              <button
                onClick={() => {
                  logout();
                  navigate("/");
                }}
                className="rounded-md border border-sky-300/50 px-3 py-1.5 text-sm font-medium text-sky-50 transition hover:bg-white/10"
              >
                Logout
              </button>
            </>
          ) : (
            <>
              <Link
                to="/login"
                className="rounded-md border border-sky-300/60 px-3 py-1.5 text-sm font-semibold text-sky-50 transition hover:bg-white/10"
              >
                Sign In
              </Link>
              <Link
                to="/create"
                className="rounded-md bg-ustc-green px-3 py-1.5 text-sm font-semibold text-white transition hover:bg-ustc-deep max-sm:hidden"
              >
                Create Cover
              </Link>
            </>
          )}
        </div>
      </div>
      <nav className="flex gap-1 overflow-x-auto px-4 pb-2 md:hidden">
        <NavLink to="/" className={linkCls} end>
          Home
        </NavLink>
        <NavLink to="/create" className={linkCls}>
          Create Cover
        </NavLink>
        {user && (
          <NavLink to="/history" className={linkCls}>
            My Covers
          </NavLink>
        )}
        {user?.role === "student" && (
          <NavLink to="/requests" className={linkCls}>
            Suggestions
          </NavLink>
        )}
        {user?.role === "admin" && (
          <NavLink to="/admin" className={linkCls}>
            Admin
          </NavLink>
        )}
      </nav>
    </header>
  );
}
