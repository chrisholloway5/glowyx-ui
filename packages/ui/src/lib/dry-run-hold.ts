import type { DryRunLabels, DryRunOwnProps, DryRunPlan } from "../components/ui/dry-run.js";

/** Whether a plan is the one from before, perhaps with more of its records. */
export function isSamePlan(before: DryRunPlan | null, now: DryRunPlan | null): boolean {
  if (before === now) return true;
  if (!before || !now) return false;
  const { add, change, remove, skip } = before.counts;
  const { counts } = now;
  if (add !== counts.add || change !== counts.change) return false;
  if (remove !== counts.remove || skip !== counts.skip) return false;
  if (before.items === now.items) return true;
  const ids = new Set(now.items.map(({ id }) => id));
  return before.items.every(({ id }) => ids.has(id));
}

/** Why a plan holds, and the number to type. */
export function holdOf(
  { counts }: DryRunPlan,
  { stopAt = {}, total, expected }: Pick<DryRunOwnProps, "stopAt" | "total" | "expected">,
  text: (n: number) => string,
  say: DryRunLabels,
): { number: number; reason: string } | null {
  const { remove, change, share } = stopAt;
  if (remove !== undefined && counts.remove > 0 && counts.remove >= remove) {
    const number = counts.remove;
    return { number, reason: say.overRemove(text(number), text(remove), number) };
  }
  if (change !== undefined && counts.change > 0 && counts.change >= change) {
    const number = counts.change;
    return { number, reason: say.overChange(text(number), text(change), number) };
  }
  const number = counts.add + counts.change + counts.remove;
  if (share !== undefined && total && number > 0 && number / total >= share) {
    return { number, reason: say.overShare(text(number), text(total), number) };
  }
  if (expected !== undefined && number > expected) {
    return { number, reason: say.overExpected(text(number), text(expected), number) };
  }
  return null;
}

/** Without what stands between the digits. That differs by language, and in one by browser. */
const bare = (text: string) => text.replace(/[\s.,'’٫٬_\u200e\u200f\u061c]/g, "");

/** Whether somebody typed this number, in their own digits or in 0 to 9, with separators or without. */
export function isNumberTyped(typed: string, number: number, text: (n: number) => string): boolean {
  return [text(number), String(number)].some((written) => bare(written) === bare(typed));
}
