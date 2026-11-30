import {
  Ban,
  Check,
  Circle,
  CircleDot,
  CircleDotDashed,
  TriangleAlert,
  type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { dueBadgeKind, type DueBadgeKind } from "@/lib/dues";
import type { Due } from "@/lib/queries/dues";

// One look per state, used on Home, the Dues screen and the party ledger: a drawn icon, a word
// and a colour. The colour is never the only signal.
const LOOK: Record<DueBadgeKind, { Icon: LucideIcon; label: string; className: string }> = {
  overdue: {
    Icon: TriangleAlert,
    label: "Overdue",
    className: "bg-destructive/15 text-state-error",
  },
  today: {
    Icon: CircleDot,
    label: "Due today",
    className: "bg-warning/15 text-warning",
  },
  upcoming: {
    Icon: Circle,
    label: "Upcoming",
    className: "bg-subtle text-foreground",
  },
  partial: {
    Icon: CircleDotDashed,
    label: "Partially paid",
    className: "bg-subtle text-foreground",
  },
  open: { Icon: Circle, label: "Open", className: "bg-subtle text-foreground" },
  settled: {
    Icon: Check,
    label: "Settled",
    className: "bg-success/15 text-success",
  },
  cancelled: {
    Icon: Ban,
    label: "Cancelled",
    className: "bg-subtle text-muted-foreground",
  },
};

export function DueStateBadge({
  due,
  today,
  className,
}: {
  due: Pick<Due, "state" | "due_date">;
  today: string;
  className?: string;
}) {
  const { Icon, label, className: look } = LOOK[dueBadgeKind(due, today)];
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center gap-1 rounded-md px-1.5 py-0.5 text-xs font-medium",
        look,
        className,
      )}
    >
      <Icon className="h-3.5 w-3.5" aria-hidden="true" />
      {label}
    </span>
  );
}
