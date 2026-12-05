import { useEffect, useState } from 'react';
import { apiGet } from '../lib/api';

const styles = {
  info: 'bg-sky-700',
  warning: 'bg-amber-600',
  success: 'bg-ustc-deep',
};

export default function BroadcastBanner() {
  const [items, setItems] = useState([]);
  const [dismissed, setDismissed] = useState([]);

  useEffect(() => {
    apiGet('/api/broadcasts/active').then(setItems).catch(() => {});
  }, []);

  const visible = items.filter((b) => !dismissed.includes(b.id));
  if (!visible.length) return null;
  const b = visible[0];

  return (
    <div className={`${styles[b.type] || styles.info} text-white`}>
      <div className="mx-auto flex max-w-7xl items-center gap-3 px-4 py-2.5 text-sm">
        <span className="rounded bg-white/20 px-2 py-0.5 text-xs font-bold tracking-wide uppercase">Notice</span>
        <p className="flex-1">
          <strong>{b.title}</strong> — {b.message}
        </p>
        <button onClick={() => setDismissed((d) => [...d, b.id])} className="rounded px-2 py-1 text-white/80 hover:bg-white/15 hover:text-white" aria-label="Dismiss">
          ✕
        </button>
      </div>
    </div>
  );
}
