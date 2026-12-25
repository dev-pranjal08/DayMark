interface ActivityRingsProps {
  focusRatio: number; // 0..1
  tasksRatio: number; // 0..1
  habitsRatio: number; // 0..1
  score: number;
  size?: number;
}

/**
 * Soft matte radial completion ring with a subtle accent arc.
 */
export function ActivityRings({
  focusRatio,
  tasksRatio,
  habitsRatio,
  score,
  size = 168,
}: ActivityRingsProps) {
  const center = size / 2;
  const stroke = Math.round(size * 0.115);
  const radius = center - stroke * 0.85;
  const circumference = 2 * Math.PI * radius;

  const progressRatio = Math.min(1, Math.max(0, score / 100));
  const dashOffset = circumference * (1 - progressRatio);

  // Subtle secondary accent lead arc echoing the two-tone white + amber ring in Image 1
  const highlightSpan = Math.min(progressRatio, 0.34);
  const highlightDash = `${circumference * highlightSpan} ${circumference}`;

  return (
    <div
      className="relative shrink-0"
      style={{ width: size, height: size }}
      role="img"
      aria-label={`Daily completion ring: ${score}% complete. Focus ${Math.round(focusRatio * 100)}%, tasks ${Math.round(tasksRatio * 100)}%, habits ${Math.round(habitsRatio * 100)}%`}
    >
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90">
        {/* Base track */}
        <circle
          cx={center}
          cy={center}
          r={radius}
          fill="none"
          stroke="var(--ring-track)"
          strokeWidth={stroke}
        />

        {/* Subtle flat accent arc */}
        <circle
          cx={center}
          cy={center}
          r={radius}
          fill="none"
          stroke="var(--accent)"
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={dashOffset}
          style={{
            transition: 'stroke-dashoffset 600ms cubic-bezier(0.16, 1, 0.3, 1)',
          }}
        />

        {/* Soft high-contrast leading cap segment */}
        {highlightSpan > 0.04 && (
          <circle
            cx={center}
            cy={center}
            r={radius}
            fill="none"
            stroke="var(--text-primary)"
            strokeOpacity="0.82"
            strokeWidth={stroke * 0.96}
            strokeLinecap="round"
            strokeDasharray={highlightDash}
            style={{
              transition: 'stroke-dasharray 600ms cubic-bezier(0.16, 1, 0.3, 1)',
            }}
          />
        )}
      </svg>

      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
        <span className="font-mono text-3xl font-bold tracking-tight text-[var(--text-primary)] tabular-nums leading-none">
          {score}%
        </span>
        <span className="mt-1.5 text-xs font-medium text-[var(--text-secondary)]">Complete</span>
      </div>
    </div>
  );
}
