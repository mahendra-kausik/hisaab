import { cn } from "@/lib/utils";

const MIN_R = 14; // an almost empty reel
const MAX_R = 38; // a full reel

/**
 * Two reels in a cassette window. The tape starts on the left reel and moves to the right one
 * as the period plays, so the picture shows how far through the period you are. `fraction` is
 * 0-1 (day / total days). The radius change is a short ease; reduced motion gets none.
 */
export function TapeCounter({ fraction, className }: { fraction: number; className?: string }) {
  const f = Math.min(1, Math.max(0, fraction));
  const left = MIN_R + (MAX_R - MIN_R) * (1 - f);
  const right = MIN_R + (MAX_R - MIN_R) * f;
  const reel = (cx: number, r: number) => (
    <g>
      <circle
        cx={cx}
        cy={46}
        r={r}
        fill="var(--text-primary)"
        fillOpacity={0.82}
        style={{ r }}
        className="transition-[r] duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none"
      />
      <circle cx={cx} cy={46} r={11} fill="var(--bg-surface)" />
      <circle
        cx={cx}
        cy={46}
        r={8}
        fill="none"
        stroke="var(--accent-text)"
        strokeWidth={2.5}
        strokeDasharray="2.5 3.2"
      />
    </g>
  );
  return (
    <svg
      viewBox="0 0 300 92"
      role="img"
      aria-label={`${Math.round(f * 100)}% of the period has passed`}
      className={cn("w-full", className)}
    >
      <rect
        x="2"
        y="2"
        width="296"
        height="88"
        rx="44"
        fill="var(--bg-subtle)"
        stroke="var(--text-primary)"
        strokeWidth="2.5"
      />
      <line
        x1="64"
        y1="86"
        x2="236"
        y2="86"
        stroke="var(--text-primary)"
        strokeOpacity="0.8"
        strokeWidth="2"
      />
      {reel(66, left)}
      {reel(234, right)}
    </svg>
  );
}
