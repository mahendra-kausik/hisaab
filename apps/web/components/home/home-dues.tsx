"use client";

import Link from "next/link";
import { Skeleton } from "@/components/ui/skeleton";
import { DueStateBadge } from "@/components/dues/due-state";
import { dueAlertText, dueAlerts, dueWhen } from "@/lib/dues";
import { formatINR } from "@/lib/format";
import { urgentDues } from "@/lib/home";
import { useDues } from "@/lib/queries/dues";
import { useParties } from "@/lib/queries/parties";
import { cn } from "@/lib/utils";
import { useWorkspace } from "@/lib/workspace";
import { JCard } from "./j-card";

/** The three dues to look at first: overdue, then today, then the soonest. */
export function HomeDues({ today, className }: { today: string; className?: string }) {
  const { active } = useWorkspace();
  const dues = useDues(active.id);
  const parties = useParties(active.id);
  const names = new Map((parties.data ?? []).map((p) => [p.id, p.name]));
  const top = urgentDues(dues.data ?? [], today, 3);
  // The summary the Home banner used to show ("3 dues overdue · 1 due today"); empty when clear.
  const summary = dueAlertText(dueAlerts(dues.data ?? [], today));

  return (
    <JCard spine="Dues" className={className}>
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 border-b-2 border-foreground pb-2">
        <div className="flex min-w-0 flex-wrap items-baseline gap-x-3">
          <h2 className="font-display text-2xl">
            <span className="sr-only">Dues, </span>Needing attention
          </h2>
          {summary && (
            <p role="status" className="text-sm font-medium">
              {summary}
            </p>
          )}
        </div>
        <Link
          href="/dues"
          className="inline-flex min-h-11 items-center text-sm font-medium text-brand underline-offset-4 outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          See all dues
        </Link>
      </div>

      {dues.isPending ? (
        <div className="flex flex-col gap-2 pt-3" aria-busy="true">
          {Array.from({ length: 3 }, (_, i) => (
            <Skeleton key={i} className="h-11 w-full" />
          ))}
        </div>
      ) : dues.isError ? (
        <p role="alert" className="pt-3 text-sm text-destructive">
          Could not load dues.
        </p>
      ) : top.length === 0 ? (
        <p className="pt-3 text-sm text-muted-foreground">
          {(dues.data ?? []).length === 0
            ? "No dues yet. Add one from the Dues page when someone owes you or you owe someone."
            : "Nothing pending. You are settled up."}
        </p>
      ) : (
        <ul>
          {top.map((due) => {
            const receivable = due.direction === "receivable";
            return (
              <li
                key={due.id}
                className="flex min-h-14 flex-wrap items-center justify-between gap-x-4 gap-y-1 border-b py-2 last:border-b-0"
              >
                <span className="min-w-0">
                  <span className="flex items-center gap-2">
                    <Link
                      href={`/parties/${due.party_id}`}
                      className="min-w-0 truncate rounded-md text-sm font-medium outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring/50"
                    >
                      {names.get(due.party_id) ?? "Unknown party"}
                    </Link>
                    <DueStateBadge due={due} today={today} />
                  </span>
                  <span className="block truncate text-xs text-muted-foreground">
                    {due.reason} · {dueWhen(due.due_date, today)}
                  </span>
                </span>
                <span
                  className={cn(
                    "shrink-0 text-sm font-bold",
                    receivable ? "text-money-in" : "text-money-out",
                  )}
                >
                  {receivable ? "They owe you" : "You owe"} {formatINR(due.outstanding_paise)}
                </span>
              </li>
            );
          })}
        </ul>
      )}
    </JCard>
  );
}
