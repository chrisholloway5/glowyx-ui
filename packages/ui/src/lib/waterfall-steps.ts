/** What a row of a waterfall is: a step up or down, or a bar from zero that shows where the steps have come to. */
export type WaterfallKind = "change" | "total" | "subtotal";

export interface WaterfallStep {
  kind: WaterfallKind;
  /** The step itself. Null for a total, and for a step whose value is missing. */
  change: number | null;
  /** Where the sum stood before the row, and where it stands after it. */
  from: number;
  to: number;
  /** For a total with a value of its own that isn't what the rows before it come to: that sum. */
  sum?: number | undefined;
}

/** Without the last bits that adding decimals leaves: 0.1 + 0.2 - 0.3 is 0, and draws nothing. */
const clean = (value: number) => Number(value.toPrecision(14));

/** Whether two sums differ by more than what adding many decimals may miss by. */
const differs = (a: number, b: number) =>
  Math.abs(a - b) > Math.max(Math.abs(a), Math.abs(b), 1e-9) * 1e-9;

/**
 * Walks from row to row and notes where each begins and ends. A missing step leaves the sum where it is. A total with a
 * value sets the sum, and the rows after it go on from there; one without shows the sum so far.
 */
export function waterfallSteps(
  values: readonly (number | null)[],
  kinds: readonly WaterfallKind[],
): WaterfallStep[] {
  let sum = 0;
  let begun = false;
  return values.map((value, row) => {
    const kind = kinds[row] ?? "change";
    const from = sum;
    if (kind === "change") {
      sum = clean(sum + (value ?? 0));
      begun ||= value !== null;
      return { kind, change: value, from, to: sum };
    }
    const wrong = value !== null && begun && differs(value, from);
    sum = value ?? from;
    begun = true;
    return { kind, change: null, from, to: sum, ...(wrong ? { sum: from } : {}) };
  });
}
