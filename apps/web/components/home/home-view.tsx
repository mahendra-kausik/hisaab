"use client";

import { DuesBanner } from "@/components/dues/dues-banner";
import { Button } from "@/components/ui/button";
import { useQuickAdd } from "@/components/transactions/quick-add-provider";
import { Plus } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { periodLabel } from "@/lib/budgets";
import { todayIn } from "@/lib/dates";
import { formatINR } from "@/lib/format";
import { comparisonText, greetingFor, hourIn, periodProgress } from "@/lib/home";
import { useMe } from "@/lib/queries/me";
import { useMonthlyReport } from "@/lib/queries/reports";
import { percentChange } from "@/lib/reports";
import { useWorkspace } from "@/lib/workspace";
import { HomeDues } from "./home-dues";
import { HomeGlance } from "./home-glance";
import { Side } from "./sides";
import { Stripe } from "@/components/shell/logo";
import { TapeCounter } from "./tape-counter";

/**
 * Home. Reads the same hooks as Reports, Dues, Accounts and Budgets, so a number here is the
 * number on the page it links to. The picture is a cassette: the period is the tape, money out
 * is Side A and money in is Side B.
 */
export function HomeView() {
  const { data: me } = useMe();
  const { active } = useWorkspace();
  const report = useMonthlyReport(active.id);

  const timezone = me?.timezone ?? "Asia/Kolkata";
  const today = todayIn(timezone);
  const firstName = me?.name.trim().split(/\s+/)[0] ?? "";
  const data = report.data;

  return (
    <div className="flex flex-col gap-8">
      <header className="flex flex-col gap-1">
        <h1 className="font-display text-4xl leading-tight text-balance md:text-5xl">
          {greetingFor(hourIn(timezone))}
          {firstName ? `, ${firstName}` : ""}
        </h1>
        <p className="text-muted-foreground">
          <span className="font-medium text-foreground">{active.name}</span>
          {data && ` · ${periodLabel(data.period_start, data.period_end)}`}
        </p>
      </header>

      {/* After the greeting, so the period comes first and the reminder second. */}
      <DuesBanner />

      <div className="grid gap-5 lg:grid-cols-[minmax(0,340px)_minmax(0,1fr)_minmax(0,1fr)]">
        <TapeLabel report={report} today={today} />
        <Side kind="out" totalPaise={data?.totals.expense_paise} today={today} />
        <Side kind="in" totalPaise={data?.totals.income_paise} today={today} />
        <HomeDues today={today} className="lg:col-span-3" />
      </div>

      <HomeGlance today={today} />
    </div>
  );
}

function TapeLabel({
  report,
  today,
}: {
  report: ReturnType<typeof useMonthlyReport>;
  today: string;
}) {
  const data = report.data;

  return (
    <section className="flex flex-col overflow-hidden rounded-lg border bg-surface">
      <Stripe />
      <div className="flex flex-1 flex-col gap-4 p-5">
        {report.isPending ? (
          <div aria-busy="true" className="flex flex-col gap-3">
            <Skeleton className="h-24 w-full" />
            <Skeleton className="h-8 w-40" />
            <Skeleton className="h-16 w-full" />
          </div>
        ) : report.isError || !data ? (
          <div role="alert" className="flex flex-col items-start gap-3 text-sm">
            <p className="text-destructive">Could not load this period.</p>
            <Button variant="outline" className="h-11" onClick={() => report.refetch()}>
              Try again
            </Button>
          </div>
        ) : (
          <TapeBody data={data} today={today} />
        )}
      </div>
    </section>
  );
}

function TapeBody({
  data,
  today,
}: {
  data: NonNullable<ReturnType<typeof useMonthlyReport>["data"]>;
  today: string;
}) {
  const { day, total, fraction } = periodProgress(data.period_start, data.period_end, today);
  const pad = (n: number) => String(n).padStart(3, "0");
  const spent = data.totals.expense_paise;
  const net = data.totals.net_paise;
  const change = percentChange(spent, data.previous.expense_paise);
  const { openAdd } = useQuickAdd();

  return (
    <>
      <div>
        <TapeCounter fraction={fraction} />
        <p className="mt-1 flex justify-between text-xs text-muted-foreground">
          <span>{shortDate(data.period_start)}</span>
          <span>{shortDate(data.period_end)}</span>
        </p>
      </div>
      <p className="flex flex-col gap-0.5 sm:flex-row sm:items-baseline sm:gap-3">
        <span className="font-ledger text-2xl font-bold tracking-wider whitespace-nowrap sm:text-3xl sm:tracking-widest">
          {pad(day)} / {pad(total)}
        </span>
        <span className="text-sm text-muted-foreground">days played</span>
      </p>
      <div className="flex flex-col gap-2 text-base">
        <p>
          You have spent{" "}
          <strong className="font-semibold text-money-out">{formatINR(spent)}</strong> so far.{" "}
          <span className="text-muted-foreground">{comparisonText(change)}.</span>
        </p>
        <p>
          {net >= 0 ? (
            <>
              <strong className="font-semibold text-money-in">{formatINR(net)}</strong> more came in
              than went out.
            </>
          ) : (
            <>
              <strong className="font-semibold text-money-out">{formatINR(-net)}</strong> more went
              out than came in.
            </>
          )}
        </p>
      </div>
      <Button className="mt-auto h-11 w-full gap-2" onClick={openAdd}>
        <Plus className="h-5 w-5" aria-hidden="true" />
        Add an entry
      </Button>
    </>
  );
}

function shortDate(iso: string): string {
  return new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-IN", {
    timeZone: "UTC",
    day: "numeric",
    month: "short",
  });
}
