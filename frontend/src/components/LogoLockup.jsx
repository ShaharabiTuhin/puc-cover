// Site logo: the real Premier University crest next to the university name
// set as text in a bold serif — crisper than a baked-in wordmark image.
export default function LogoLockup({ crestClass = 'h-10', textClass = 'text-sm' }) {
  return (
    <span className="flex items-center gap-2.5">
      <img src="/puc-logo.png" alt="Premier University crest" className={`${crestClass} w-auto shrink-0`} />
      <span className={`font-display leading-tight font-bold text-ustc-deep ${textClass}`}>
        Premier University
        <span className="block text-[0.7em] font-normal text-slate-500 italic">Center of Excellence for Quality Learning</span>
      </span>
    </span>
  );
}
