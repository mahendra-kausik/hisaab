"use client";

import { dueAlerts } from "@/lib/dues";
import { todayIn } from "@/lib/dates";
import { useDues } from "@/lib/queries/dues";
import { useMe } from "@/lib/queries/me";
import { useWorkspace } from "@/lib/workspace";

/** Overdue / due-today count for the active workspace and the user's timezone. */
export function useDueAlerts() {
  const { active } = useWorkspace();
  const me = useMe();
  const dues = useDues(active.id);
  const today = todayIn(me.data?.timezone ?? "Asia/Kolkata");
  return { counts: dueAlerts(dues.data ?? [], today), today, workspaceId: active.id };
}
