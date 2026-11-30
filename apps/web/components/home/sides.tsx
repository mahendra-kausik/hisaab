"use client";

import Link from "next/link";
import { ArrowDownLeft, ArrowUpRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useQuickAdd } from "@/components/transactions/quick-add-provider";
import { formatDate } from "@/lib/dates";
import { formatINR } from "@/lib/format";
import { useCategories } from "@/lib/queries/categories";
import { useTransactions } from "@/lib/queries/transactions";
import { toRows } from "@/lib/transactions";
import { cn } from "@/lib/utils";
import { useWorkspace } from "@/lib/workspace";

const SIDES = {
  out: {
    title: "Side A",
    subtitle: "Money out",
    type: "expense",
    empty: "No expenses yet",
    Icon: ArrowUpRight,
    tone: "text-money-out",
    sign: "−",
  },
  in: {
    title: "Side B",
    subtitle: "Money in",
    type: "income",
    empty: "No income yet",
    Icon: ArrowDownLeft,
    tone: "text-money-in",
    sign: "+",
  },
} as const;

/**
 * One side of the tape: the latest five entries of one kind, with the period total on top.
 * The two lists share this component; only the kind changes.
 */
export function Side({
  kind,
  totalPaise,
  today,
  className,
}: {
  kind: "out" | "in";
  totalPaise: number | undefined;
  today: string;
  className?: string;
}) {
  const side = SIDES[kind];
  const { active } = useWorkspace();
  const { openAdd } = useQuickAdd();
  const list = useTransactions(active.id, { type: side.type, limit: "5" });
  const categories = useCategories(active.id);

  const names = new Map((categories.data ?? []).map((c) => [c.id, c.name]));
  const rows = toRows(list.data?.pages[0]?.items ?? []).slice(0, 5);

  return (
    <section className={cn("flex flex-col rounded-lg border bg-surface p-5", className)}>
      <div className="flex items-baseline justify-between gap-3 border-b-2 border-foreground pb-2">
        <h2 className="flex min-w-0 items-baseline gap-2 font-display text-2xl">
          {side.title}
          <span className="flex items-center gap-1 font-sans text-sm font-medium text-muted-foreground">
            <side.Icon className={cn("h-4 w-4", side.tone)} aria-hidden="true" />
            {side.subtitle}
          </span>
        </h2>
        {totalPaise !== undefined && (
          <span className={cn("shrink-0 text-lg font-bold whitespace-nowrap", side.tone)}>
            {side.sign}
            {formatINR(totalPaise)}
          </span>
        )}
      </div>

      {list.isPending ? (
        <div className="flex flex-col gap-2 pt-3" aria-busy="true">
          {Array.from({ length: 4 }, (_, i) => (
            <Skeleton key={i} className="h-9 w-full" />
          ))}
        </div>
      ) : list.isError ? (
        <div role="alert" className="flex flex-col items-start gap-2 pt-3 text-sm">
          <p className="text-destructive">Could not load this list.</p>
          <Button variant="outline" className="h-11" onClick={() => list.refetch()}>
            Try again
          </Button>
        </div>
      ) : rows.length === 0 ? (
        <div className="flex flex-col items-start gap-2 pt-3 text-sm">
          <p className="text-muted-foreground">{side.empty}.</p>
          <Button className="h-11" onClick={openAdd}>
            Add your first {kind === "out" ? "expense" : "income"}
          </Button>
        </div>
      ) : (
        <ul className="flex-1 bg-[repeating-linear-gradient(to_bottom,transparent_0,transparent_43px,var(--border-default)_43px,var(--border-default)_44px)]">
          {rows.map((row) => {
            const category = row.categoryId ? names.get(row.categoryId) : undefined;
            return (
              <li key={row.id} className="flex h-11 items-center justify-between gap-3">
                <span className="min-w-0">
                  <span className="block truncate text-sm font-medium">
                    {row.note ?? category ?? (kind === "out" ? "Uncategorized" : "Income")}
                  </span>
                  <span className="block truncate text-xs text-muted-foreground">
                    {[formatDate(row.occurredOn, today), row.note ? category : undefined]
                      .filter(Boolean)
                      .join(" · ")}
                  </span>
                </span>
                <span className={cn("shrink-0 text-sm font-bold", side.tone)}>
                  {side.sign}
                  {formatINR(row.amountPaise)}
                </span>
              </li>
            );
          })}
        </ul>
      )}

      {rows.length > 0 && (
        <Link
          href={`/transactions?type=${side.type}`}
          className="mt-auto inline-flex min-h-11 items-center pt-2 text-sm font-medium text-brand underline-offset-4 outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          See all {kind === "out" ? "expenses" : "income"}
        </Link>
      )}
    </section>
  );
}
