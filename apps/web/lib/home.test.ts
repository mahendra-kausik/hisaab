import { describe, expect, it } from "vitest";
import { comparisonText, greetingFor, hourIn, periodProgress, urgentDues } from "./home";
import { dueBadgeKind } from "./dues";

describe("greetingFor", () => {
  it("changes at noon and at 5 pm", () => {
    expect(greetingFor(0)).toBe("Good morning");
    expect(greetingFor(11)).toBe("Good morning");
    expect(greetingFor(12)).toBe("Good afternoon");
    expect(greetingFor(16)).toBe("Good afternoon");
    expect(greetingFor(17)).toBe("Good evening");
    expect(greetingFor(23)).toBe("Good evening");
  });
});

describe("hourIn", () => {
  it("reads the hour in the given zone", () => {
    // 18:30 UTC is midnight (00:00) in Kolkata, which is UTC+5:30.
    expect(hourIn("Asia/Kolkata", new Date("2026-11-30T18:30:00Z"))).toBe(0);
    expect(hourIn("UTC", new Date("2026-11-30T18:30:00Z"))).toBe(18);
  });
});

describe("periodProgress", () => {
  it("counts the first day as day 1 and clamps to the period", () => {
    expect(periodProgress("2026-11-25", "2026-12-24", "2026-11-25")).toEqual({
      day: 1,
      total: 30,
      fraction: 1 / 30,
    });
    expect(periodProgress("2026-11-25", "2026-12-24", "2026-11-30").day).toBe(6);
    expect(periodProgress("2026-11-25", "2026-12-24", "2027-01-05").day).toBe(30);
    expect(periodProgress("2026-11-25", "2026-12-24", "2026-11-01").day).toBe(1);
  });
});

describe("urgentDues", () => {
  const due = (
    due_date: string | undefined,
    state: "open" | "overdue" | "settled" | "cancelled",
  ) => ({
    due_date,
    state,
  });
  it("puts overdue first, then today, then soonest, and drops settled and cancelled", () => {
    const today = "2026-12-01";
    const list = [
      due("2026-12-05", "open"),
      due("2026-12-01", "open"),
      due("2026-11-20", "overdue"),
      due("2026-11-10", "settled"),
      due("2026-11-15", "cancelled"),
      due(undefined, "open"),
      due("2026-11-28", "overdue"),
    ];
    expect(urgentDues(list, today, 10).map((d) => d.due_date)).toEqual([
      "2026-11-20",
      "2026-11-28",
      "2026-12-01",
      "2026-12-05",
      undefined,
    ]);
    expect(urgentDues(list, today, 2)).toHaveLength(2);
  });
});

describe("dueBadgeKind", () => {
  const today = "2026-12-01";
  it("maps each state to one badge", () => {
    expect(dueBadgeKind({ state: "overdue", due_date: "2026-11-01" }, today)).toBe("overdue");
    expect(dueBadgeKind({ state: "open", due_date: today }, today)).toBe("today");
    expect(dueBadgeKind({ state: "partially_paid", due_date: "2026-12-03" }, today)).toBe(
      "partial",
    );
    expect(dueBadgeKind({ state: "open", due_date: "2026-12-03" }, today)).toBe("upcoming");
    expect(dueBadgeKind({ state: "open", due_date: "2027-03-01" }, today)).toBe("open");
    expect(dueBadgeKind({ state: "settled", due_date: "2026-11-01" }, today)).toBe("settled");
    expect(dueBadgeKind({ state: "cancelled", due_date: undefined }, today)).toBe("cancelled");
  });
});

describe("comparisonText", () => {
  it("words each case", () => {
    expect(comparisonText(-12)).toBe("12% less than last period");
    expect(comparisonText(5)).toBe("5% more than last period");
    expect(comparisonText(0)).toBe("Same as last period");
    expect(comparisonText(null)).toBe("Nothing spent last period to compare with");
  });
});
