import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/**
 * A Home section dressed as a J-card: a graphite spine down the left edge carries the title in
 * gold, like the spine of a cassette insert; the body sits on the card surface to its right.
 * The spine is decoration (aria-hidden): each section keeps its own heading, with the spine's
 * word as an sr-only prefix, so nothing is read twice.
 */
export function JCard({
  spine,
  className,
  children,
}: {
  spine: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <section className={cn("flex overflow-hidden rounded-lg border bg-surface", className)}>
      <div
        aria-hidden="true"
        className="flex w-9 shrink-0 items-center justify-center bg-rail py-4 text-brand-on-rail"
      >
        <span className="rotate-180 font-display text-sm tracking-[0.2em] whitespace-nowrap uppercase [writing-mode:vertical-rl]">
          {spine}
        </span>
      </div>
      <div className="flex min-w-0 flex-1 flex-col p-5">{children}</div>
    </section>
  );
}
