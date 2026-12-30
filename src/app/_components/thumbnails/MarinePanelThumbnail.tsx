export default function MarinePanelThumbnail() {
  return (
    <div
      aria-hidden="true"
      className="flex flex-col items-center justify-center rounded-xl border border-border bg-background/85 p-3"
    >
      <svg width="92" height="68" viewBox="0 0 92 68" fill="none">
        <rect x="4" y="8" width="84" height="52" rx="5" stroke="#52525B" strokeWidth="1.5" />
        <rect x="14" y="20" width="12" height="24" rx="2" stroke="#38BDF8" strokeWidth="1.4" />
        <rect x="31" y="20" width="12" height="24" rx="2" stroke="#38BDF8" strokeWidth="1.4" />
        <rect x="48" y="20" width="12" height="24" rx="2" stroke="#38BDF8" strokeWidth="1.4" />
        <rect x="65" y="20" width="12" height="24" rx="2" stroke="#38BDF8" strokeWidth="1.4" />
      </svg>
      <span className="mt-2 font-mono text-[10px] tracking-wider text-sky-300">LED BACKLIT</span>
    </div>
  );
}
