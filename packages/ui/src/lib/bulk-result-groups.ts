import type { BulkOutcome, BulkResultLabels } from "../components/ui/bulk-result.js";

/** Records that failed for one cause, or those that were left out. */
export interface BulkGroup {
  key: string;
  cause: string;
  records: BulkOutcome[];
  skipped: boolean;
}

/** The failed by cause, the biggest first, and those left out at the end. */
export function bulkGroupsOf(
  outcomes: readonly BulkOutcome[],
  say: Pick<BulkResultLabels, "skipped" | "noCause">,
): BulkGroup[] {
  const failed = new Map<string, BulkGroup>();
  const skipped: BulkGroup = { key: "skipped", cause: say.skipped, records: [], skipped: true };
  for (const outcome of outcomes) {
    if (outcome.status === "skipped") skipped.records.push(outcome);
    if (outcome.status !== "failed") continue;
    const key = `failed:${outcome.causeId ?? outcome.cause ?? ""}`;
    let group = failed.get(key);
    if (!group) {
      group = { key, cause: outcome.cause || say.noCause, records: [], skipped: false };
      failed.set(key, group);
    }
    group.records.push(outcome);
  }
  const sorted = [...failed.values()].sort((a, b) => b.records.length - a.records.length);
  return skipped.records.length > 0 ? [...sorted, skipped] : sorted;
}
