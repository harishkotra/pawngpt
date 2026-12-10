function clamp(value: number): number {
  return Math.min(100, Math.max(0, Math.round(value)));
}

export function suspicionLevel(value: number): { label: string; color: string } {
  if (value < 25) return { label: "Charmed", color: "#2f5d50" };
  if (value < 50) return { label: "Watching you", color: "#c07b22" };
  if (value < 75) return { label: "Suspicious", color: "#a8442b" };
  return { label: "Calling the cops", color: "#6f2b25" };
}

export function SuspicionMeter({ value, className = "" }: { value: number; className?: string }) {
  const v = clamp(value);
  const level = suspicionLevel(v);

  return (
    <div className={`paper-panel p-4 ${className}`}>
      <div className="flex items-baseline justify-between gap-2">
        <h2 className="label">Suspicion</h2>
        <span className="font-mono text-[11px] font-bold tabular-nums text-ink-soft">{v}/100</span>
      </div>

      <div className="relative mt-3 h-5 overflow-hidden border-2 border-ink/80 bg-paper">
        <div
          className="h-full transition-[width,background-color] duration-500 ease-out"
          style={{ width: `${v}%`, backgroundColor: level.color }}
        />
        <div className="meter-ticks absolute inset-0" />
        {[25, 50, 75].map((tick) => (
          <span
            key={tick}
            className="absolute top-0 h-full w-px bg-ink/30"
            style={{ left: `${tick}%` }}
          />
        ))}
      </div>

      <div className="mt-2 flex items-center justify-between gap-2 font-mono text-[9px] uppercase tracking-[0.12em] text-ink-soft">
        <span>Trusting</span>
        <span className="font-bold" style={{ color: level.color }}>
          {level.label}
        </span>
        <span>Frisked</span>
      </div>
    </div>
  );
}
