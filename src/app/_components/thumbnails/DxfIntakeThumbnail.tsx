export default function DxfIntakeThumbnail() {
  return (
    <div
      aria-hidden="true"
      className="flex flex-col items-center justify-center rounded-xl border border-border bg-background/85 p-3"
    >
      <svg width="92" height="68" viewBox="0 0 92 68" fill="none">
        <rect x="4" y="4" width="84" height="60" rx="3" stroke="#EF4444" strokeWidth="1.5" />
        <circle cx="15" cy="15" r="4" stroke="#EF4444" strokeWidth="1.3" />
        <circle cx="77" cy="15" r="4" stroke="#EF4444" strokeWidth="1.3" />
        <circle cx="15" cy="53" r="4" stroke="#EF4444" strokeWidth="1.3" />
        <circle cx="77" cy="53" r="4" stroke="#EF4444" strokeWidth="1.3" />
        <circle cx="48" cy="36" r="13" stroke="#EF4444" strokeWidth="1.4" />
        <line x1="25" y1="12" x2="25" y2="56" stroke="#3B82F6" strokeWidth="1.3" />
      </svg>
      <span className="mt-2 font-mono text-[10px] tabular-nums text-muted-foreground">
        6.00&quot; × 3.85&quot;
      </span>
    </div>
  );
}
