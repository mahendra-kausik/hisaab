import { daysBetween } from "./dates";
import { dueSection, type DueSection } from "./dues";
import type { components } from "@/lib/api/schema";

type Due = components["schemas"]["DueResponse"];

/** "Good morning" before noon, "Good afternoon" until 5 pm, "Good evening" after that. */
export function greetingFor(hour: number): string {
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

/** The hour (0-23) right now in the given IANA time zone. */
export function hourIn(timeZone: string, now: Date = new Date()): number {
  const hour = new Intl.DateTimeFormat("en-GB", {
    timeZone,
    hour: "numeric",
    hourCycle: "h23",
  })
    .formatToParts(now)
    .find((p) => p.type === "hour")?.value;
  return Number(hour ?? 0);
}

/**
 * How far through the period "today" is. `day` is 1 on the first day and never passes `total`;
 * `fraction` (0-1) drives how much tape has moved from the left reel to the right one.
 */
export function periodProgress(
  start: string,
  end: string,
  today: string,
): { day: number; total: number; fraction: number } {
  const total = Math.max(1, daysBetween(start, end) + 1);
  const day = Math.min(total, Math.max(1, daysBetween(start, today) + 1));
  return { day, total, fraction: day / total };
}

const RANK: Partial<Record<DueSection, number>> = {
  overdue: 0,
  today: 1,
  upcoming: 2,
  later: 3,
};

/** The dues worth looking at first: overdue, then today, then soonest. Settled and cancelled are left out. */
export function urgentDues<T extends Pick<Due, "state" | "due_date">>(
  dues: T[],
  today: string,
  limit: number,
): T[] {
  return dues
    .map((d) => ({ d, rank: RANK[dueSection(d, today)] }))
    .filter((x): x is { d: T; rank: number } => x.rank !== undefined)
    .sort(
      (a, b) =>
        a.rank - b.rank ||
        (a.d.due_date ?? "9999-12-31").localeCompare(b.d.due_date ?? "9999-12-31"),
    )
    .slice(0, limit)
    .map((x) => x.d);
}

/** "12% less than last period", "5% more than last period", or a note when there is nothing to compare. */
export function comparisonText(percent: number | null): string {
  if (percent === null) return "Nothing spent last period to compare with";
  if (percent === 0) return "Same as last period";
  return `${Math.abs(percent)}% ${percent < 0 ? "less" : "more"} than last period`;
}
