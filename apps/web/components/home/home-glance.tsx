"use client";

import Link from "next/link";
import {
  Building2,
  ChartColumn,
  ChevronRight,
  PiggyBank,
  Repeat,
  Tags,
  Users,
  type LucideIcon,
} from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { budgetState } from "@/lib/budgets";
import { formatDate } from "@/lib/dates";
import { formatINR } from "@/lib/format";
import { useAccounts } from "@/lib/queries/accounts";
import { useBudgets } from "@/lib/queries/budgets";
import { useCategories } from "@/lib/queries/categories";
import { useRecurring } from "@/lib/queries/recurring";
import { cn } from "@/lib/utils";
import { useWorkspace } from "@/lib/workspace";

const MORE_LINK =
  "inline-flex min-h-11 items-center text-sm font-medium text-brand underline-offset-4 outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring/50";
const BAR = {
  ok: "bg-primary",
  warning: "bg-warning",
  over: "bg-destructive",
} as const;

function Heading({ children }: { children: React.ReactNode }) {
  return <h2 className="border-b-2 border-foreground pb-2 font-display text-2xl">{children}</h2>;
}

function Balances() {
  const { active } = useWorkspace();
  const accounts = useAccounts(active.id);
  const open = (accounts.data ?? []).filter((a) => !a.archived_at);
  const total = open.reduce((sum, a) => sum + a.balance_paise, 0);

  return (
    <section>
      <Heading>Balances</Heading>
      {accounts.isPending ? (
        <Skeleton className="mt-3 h-24 w-full" />
      ) : (
        <>
          <p className="pt-3 text-xl font-bold">{formatINR(total)}</p>
          <p className="text-xs text-muted-foreground">
            across {open.length} {open.length === 1 ? "account" : "accounts"}
          </p>
          <ul className="pt-1">
            {open.slice(0, 3).map((a) => (
              <li key={a.id} className="flex min-h-9 items-center justify-between gap-3 text-sm">
                <span className="truncate">{a.name}</span>
                <span className={cn("shrink-0 font-bold", a.balance_paise < 0 && "text-money-out")}>
                  {formatINR(a.balance_paise)}
                </span>
              </li>
            ))}
          </ul>
          <Link href="/accounts" className={MORE_LINK}>
            All accounts
          </Link>
        </>
      )}
    </section>
  );
}

function Budgets() {
  const { active } = useWorkspace();
  const budgets = useBudgets(active.id);
  const items = [...(budgets.data?.items ?? [])]
    .sort((a, b) => b.spent_paise / b.amount_paise - a.spent_paise / a.amount_paise)
    .slice(0, 2);

  return (
    <section>
      <Heading>Budgets</Heading>
      {budgets.isPending ? (
        <Skeleton className="mt-3 h-24 w-full" />
      ) : items.length === 0 ? (
        <p className="pt-3 text-sm text-muted-foreground">No budgets set for this period.</p>
      ) : (
        <ul className="flex flex-col gap-3 pt-3">
          {items.map((b) => {
            const state = budgetState(b.spent_paise, b.amount_paise);
            const pct = Math.min(100, Math.round((b.spent_paise * 100) / b.amount_paise));
            return (
              <li key={b.category_id ?? b.category_name}>
                <div className="flex items-baseline justify-between gap-3 text-sm">
                  <span className="truncate font-medium">
                    {b.category_name}
                    {state === "over" && (
                      <span className="ml-2 text-xs font-medium text-state-error">Over budget</span>
                    )}
                    {state === "warning" && (
                      <span className="ml-2 text-xs font-medium text-warning">
                        Close to the limit
                      </span>
                    )}
                  </span>
                  <span className="shrink-0 text-xs text-muted-foreground">
                    {formatINR(b.spent_paise)} of {formatINR(b.amount_paise)}
                  </span>
                </div>
                <div
                  className="mt-1 h-2 overflow-hidden rounded-full bg-subtle"
                  role="progressbar"
                  aria-valuenow={pct}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-label={`${b.category_name} budget used`}
                >
                  <div
                    className={cn("h-full rounded-full", BAR[state])}
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </li>
            );
          })}
        </ul>
      )}
      <Link href="/budgets" className={MORE_LINK}>
        All budgets
      </Link>
    </section>
  );
}

function ComingUp({ today }: { today: string }) {
  const { active } = useWorkspace();
  const rules = useRecurring(active.id);
  const categories = useCategories(active.id);
  const names = new Map((categories.data ?? []).map((c) => [c.id, c.name]));
  const next = (rules.data ?? [])
    .filter((r) => !r.paused && r.upcoming.length > 0)
    .sort((a, b) => a.upcoming[0].localeCompare(b.upcoming[0]))
    .slice(0, 2);

  return (
    <section>
      <Heading>Coming up</Heading>
      {rules.isPending ? (
        <Skeleton className="mt-3 h-24 w-full" />
      ) : next.length === 0 ? (
        <p className="pt-3 text-sm text-muted-foreground">No recurring entries scheduled.</p>
      ) : (
        <ul className="pt-1">
          {next.map((r) => (
            <li key={r.id} className="flex min-h-11 items-center justify-between gap-3 text-sm">
              <span className="min-w-0">
                <span className="block truncate font-medium">
                  {r.note ??
                    (r.category_id ? names.get(r.category_id) : undefined) ??
                    (r.type === "income" ? "Income" : "Expense")}
                </span>
                <span className="block text-xs text-muted-foreground">
                  {formatDate(r.upcoming[0], today)}
                </span>
              </span>
              <span
                className={cn(
                  "shrink-0 font-bold",
                  r.type === "income" ? "text-money-in" : "text-money-out",
                )}
              >
                {r.type === "income" ? "+" : "−"}
                {formatINR(r.amount_paise)}
              </span>
            </li>
          ))}
        </ul>
      )}
      <Link href="/recurring" className={MORE_LINK}>
        All recurring
      </Link>
    </section>
  );
}

const PLACES: { label: string; href: string; icon: LucideIcon }[] = [
  { label: "Reports", href: "/reports", icon: ChartColumn },
  { label: "Budgets", href: "/budgets", icon: PiggyBank },
  { label: "Recurring", href: "/recurring", icon: Repeat },
  { label: "Parties", href: "/parties", icon: Users },
  { label: "Projects", href: "/projects", icon: Building2 },
  { label: "Categories", href: "/categories", icon: Tags },
];

/** Balances, budgets and what is coming up, then plain links to the rest of the app. */
export function HomeGlance({ today }: { today: string }) {
  return (
    <div className="flex flex-col gap-8">
      <div className="grid gap-8 md:grid-cols-3">
        <Balances />
        <Budgets />
        <ComingUp today={today} />
      </div>
      <nav aria-label="More places" className="flex flex-col gap-2">
        <h2 className="border-b-2 border-foreground pb-2 font-display text-2xl">Go to</h2>
        <ul className="flex flex-wrap gap-2 pt-1">
          {PLACES.map(({ label, href, icon: Icon }) => (
            <li key={href}>
              <Link
                href={href}
                className="inline-flex min-h-11 items-center gap-2 rounded-lg border bg-surface px-4 text-sm font-medium outline-none transition-colors hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50"
              >
                <Icon className="h-4 w-4" aria-hidden="true" />
                {label}
                <ChevronRight className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  );
}
