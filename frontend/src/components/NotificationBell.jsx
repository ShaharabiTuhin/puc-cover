import { useEffect, useRef, useState } from 'react';
import { apiGet } from '../lib/api';

const SEEN_KEY = 'puc_notif_seen_at';

// Header bell: shows the admin's broadcasts as notifications, newest first,
// with an unread count dot. Opening the panel marks everything seen
// (remembered in localStorage), so the dot only returns for new notices.
export default function NotificationBell() {
  const [items, setItems] = useState([]);
  const [open, setOpen] = useState(false);
  const [unread, setUnread] = useState(0);
  const wrapRef = useRef(null);

  useEffect(() => {
    apiGet('/api/broadcasts/active')
      .then((list) => {
        if (!Array.isArray(list)) return;
        const sorted = [...list].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
        setItems(sorted);
        const seenAt = localStorage.getItem(SEEN_KEY);
        const seenTime = seenAt ? new Date(seenAt).getTime() : 0;
        setUnread(sorted.filter((n) => new Date(n.createdAt).getTime() > seenTime).length);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!open) return undefined;
    const onDocClick = (e) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) setOpen(false);
    };
    const onKey = (e) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onDocClick);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDocClick);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const toggle = () => {
    if (!open) {
      // Opening the panel marks all notifications as seen.
      localStorage.setItem(SEEN_KEY, new Date().toISOString());
      setUnread(0);
    }
    setOpen((v) => !v);
  };

  return (
    <div ref={wrapRef} className="relative">
      <button
        type="button"
        onClick={toggle}
        aria-label="Notifications"
        className="relative rounded-md p-2 text-sky-50 transition hover:bg-white/10 hover:text-white"
      >
        <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" />
          <path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" />
        </svg>
        {unread > 0 && (
          <span className="absolute top-0.5 right-0.5 grid h-[18px] min-w-[18px] place-items-center rounded-full bg-red-500 px-1 text-[10px] font-bold text-white">
            {unread}
          </span>
        )}
      </button>
      {open && (
        <div className="absolute right-0 z-50 mt-2 max-h-96 w-80 max-w-[90vw] overflow-auto rounded-2xl border border-slate-200 bg-white text-slate-700 shadow-2xl">
          <p className="border-b border-slate-100 px-4 py-3 text-sm font-bold text-ustc-navy">Notifications</p>
          {items.length === 0 ? (
            <p className="px-4 py-6 text-center text-sm text-slate-500">No notifications yet.</p>
          ) : (
            <ul className="divide-y divide-slate-100">
              {items.map((n) => (
                <li key={n.id} className="px-4 py-3">
                  <p className="text-sm font-semibold text-slate-800">{n.title}</p>
                  <p className="mt-0.5 text-sm leading-relaxed text-slate-600">{n.message}</p>
                  <p className="mt-1 text-xs text-slate-400">{new Date(n.createdAt).toLocaleDateString()}</p>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
