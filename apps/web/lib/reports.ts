import { formatINR } from "./format";

/**
 * Net can be negative, and a percentage against a negative (or zero-crossing) base reads as
 * growth when it is not (-₹50 to +₹20 would say "+140%"). So Net is compared in rupees.
 */
export function netChangeText(current: number, previous: number): string {
  const delta = current - previous;
  if (delta === 0) return "Same as the previous period";
  return `${delta > 0 ? "+" : "−"}${formatINR(Math.abs(delta))} vs previous period`;
}

/**
 * Change versus the previous period as a whole percent (integer maths, rounded half away from
 * zero). Null when the previous period had nothing, because a percentage of zero means nothing.
 */
export function percentChange(current: number, previous: number): number | null {
  if (previous === 0) return null;
  const diff = (current - previous) * 100;
  // `+ 0` turns a rounded-away negative (-0) into plain 0 so it never prints as "-0%".
  return Math.sign(diff) * Math.round(Math.abs(diff) / Math.abs(previous)) + 0;
}
