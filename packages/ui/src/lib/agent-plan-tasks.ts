import type { ReactNode } from "react";
import { isActive, type RunStatus } from "./run-status.js";

/**
 * The sums behind Agent Plan: what becomes of a plan that is rewritten, how much of it is done, and
 * which part of a long one shows.
 * Kept free of "use client" so any module can import it.
 */

/** Where a task is: a state of any work, or left out of the plan. */
export type AgentPlanTaskStatus = RunStatus | "skipped";

/** One task of a plan. */
export interface AgentPlanTask {
  /** It stays the same when the agent rewrites the plan: by it a task is known again. */
  id: string;
  title: string;
  status: AgentPlanTaskStatus;
  /** What there is to say about it, in a few words. */
  note?: ReactNode | undefined;
  /** What it is made of. */
  items?: readonly AgentPlanTask[] | undefined;
}

/** A task as it is drawn. */
export interface ShownTask extends AgentPlanTask {
  items?: readonly ShownTask[] | undefined;
  /** It was finished once, and has begun anew. */
  again?: boolean | undefined;
}

const ended = (status: AgentPlanTaskStatus) => status === "done" || status === "error";

/** A task that isn't in the plan any more. What was finished was done, and all else is skipped. */
function drop(task: ShownTask): ShownTask {
  return ended(task.status)
    ? task
    : { ...task, status: "skipped", ...(task.items && { items: task.items.map(drop) }) };
}

/**
 * The next plan, with the tasks of the last one that it leaves out: each stays behind the one it stood
 * behind. `removed` are those that somebody took out by hand, who knows that they are gone.
 */
export function mergePlan(
  shown: readonly ShownTask[],
  next: readonly AgentPlanTask[],
  removed?: ReadonlySet<string>,
): ShownTask[] {
  const before = new Map(shown.map((task) => [task.id, task]));
  const merged = next.map((task): ShownTask => {
    const last = before.get(task.id);
    if (!last) return task;
    const again = isAgain(last, task);
    const items =
      last.items || task.items ? mergePlan(last.items ?? [], task.items ?? [], removed) : undefined;
    return { ...task, ...(again && { again }), ...(items && { items }) };
  });
  const ids = new Set(next.map(({ id }) => id));
  let at = 0;
  for (const task of shown) {
    if (ids.has(task.id)) at = merged.findIndex(({ id }) => id === task.id) + 1;
    else if (!removed?.has(task.id)) merged.splice(at++, 0, drop(task));
  }
  return merged;
}

function isAgain(last: ShownTask, { status }: AgentPlanTask): boolean {
  if (last.again) return true;
  return ended(last.status) && status !== "skipped" && isActive(status);
}

/** How many tasks there are, without the skipped ones, and how many of them are done. */
export function countTasks(tasks: readonly AgentPlanTask[]): { done: number; total: number } {
  const counted = tasks.filter(({ status }) => status !== "skipped");
  return { done: counted.filter(({ status }) => status === "done").length, total: counted.length };
}

/** The place of the task that is worked on, else of the one that comes next, or -1. */
export function presentTask(tasks: readonly AgentPlanTask[]): number {
  const running = tasks.findIndex(({ status }) => status === "running" || status === "waiting");
  return running >= 0 ? running : tasks.findIndex(({ status }) => status === "pending");
}

/**
 * Which part of a long plan shows: `limit` tasks round the present one, and more where several run
 * that are further apart. One hidden task isn't worth a button, so it shows too.
 */
export function planWindow(
  tasks: readonly AgentPlanTask[],
  limit: number,
): { start: number; end: number } {
  const count = tasks.length;
  if (count <= limit) return { start: 0, end: count };
  const present = presentTask(tasks);
  const at = present < 0 ? count - 1 : present;
  const lastRunning = tasks.reduce(
    (last, { status }, i) => (status === "running" || status === "waiting" ? i : last),
    at,
  );
  // Two that are done stay in sight above it.
  let start = Math.max(0, Math.min(at - 2, count - limit));
  let end = Math.max(start + Math.max(1, limit), lastRunning + 1);
  if (start === 1) start = 0;
  if (end >= count - 1) end = count;
  return { start, end };
}
