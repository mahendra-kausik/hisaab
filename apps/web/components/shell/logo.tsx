import { cn } from "@/lib/utils";

/** The mark: a cassette window with two reels. Colors come from the surrounding text color and the gold token. */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 26" className={cn("h-6 w-auto", className)} aria-hidden="true">
      <rect
        x="1.5"
        y="1.5"
        width="37"
        height="23"
        rx="6"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.5"
      />
      <circle cx="13" cy="13" r="5" fill="none" stroke="var(--accent-primary)" strokeWidth="3" />
      <circle cx="27" cy="13" r="5" fill="none" stroke="var(--accent-primary)" strokeWidth="3" />
    </svg>
  );
}

/** Mark plus the hand-lettered name. Pass `text-rail-foreground` etc. through className. */
export function Logo({ className }: { className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <LogoMark />
      <span className="font-display text-2xl leading-none">Hisaab</span>
    </span>
  );
}

/** The two-tone gold band that tops the rail, the phone bar and the auth screens. */
export function Stripe({ className }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={cn("h-2 w-full shrink-0", className)}
      style={{
        background: "linear-gradient(var(--stripe-1) 0 50%, var(--stripe-2) 50% 100%)",
      }}
    />
  );
}
