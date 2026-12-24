import type { QueryCondition, QueryField } from "./query-conditions.js";
import type { DataTableState } from "./table-model.js";

/*
 * What stands in the controls of Data Table Filters, and the condition it makes: a list of ticks, the
 * two ends of a range. Kept from the component, so that both ways can be read side by side.
 */

/** What a condition says about its column. */
export type FilterValue = Pick<QueryCondition, "operator" | "value">;

/** The filter of a column, if it has one. */
export function filterOf(
  filters: DataTableState["filters"],
  column: string,
): FilterValue | undefined {
  return filters.find(({ field }) => field === column);
}

/** The filters with this one in the place of all on that column, or without any for `null`. */
export function withFilter(
  filters: DataTableState["filters"],
  column: string,
  filter: FilterValue | null,
): DataTableState["filters"] {
  const at = filters.findIndex(({ field }) => field === column);
  const others = filters.filter(({ field }) => field !== column);
  if (!filter) return others;
  const { operator, value } = filter;
  const next = { id: filters[at]?.id ?? column, field: column, operator, value };
  return at < 0 ? [...others, next] : [...others.slice(0, at), next, ...others.slice(at)];
}

const textOf = (value: unknown) => (value === null || value === undefined ? "" : String(value));
const listOf = (value: unknown): unknown[] => (Array.isArray(value) ? value : [value]);

/** The ticked options. `""` stands for rows that have nothing there. */
export function chosenValues(filter: FilterValue | undefined): string[] {
  if (filter?.operator === "empty") return [""];
  if (filter?.operator !== "is" && filter?.operator !== "include") return [];
  return listOf(filter.value).map(textOf).filter(Boolean);
}

export function choiceFilter(
  chosen: readonly string[],
  { multiple }: Pick<QueryField, "multiple"> = {},
): FilterValue | null {
  if (chosen.length === 0) return null;
  if (chosen.includes("")) return { operator: "empty", value: undefined };
  return { operator: multiple ? "include" : "is", value: [...chosen] };
}

/** The two ends as they stand in their fields. */
export type RangeText = readonly [from: string, to: string];

const starts = ["at-least", "from"];
const ends = ["at-most", "until"];

export function rangeText(filter: FilterValue | undefined): RangeText {
  if (!filter) return ["", ""];
  const { operator, value } = filter;
  const [first, second] = listOf(value).map(textOf);
  if (operator === "between") return [first ?? "", second ?? ""];
  // One day, or one number, is a range too.
  if (operator === "is" && second === undefined) return [first ?? "", first ?? ""];
  if (starts.includes(operator)) return [first ?? "", ""];
  return ends.includes(operator) ? ["", first ?? ""] : ["", ""];
}

export function rangeFilter(kind: QueryField["kind"], [from, to]: RangeText): FilterValue | null {
  const isDate = kind === "date";
  const read = (text: string) => (isDate ? text : Number(text));
  if (from && to) return { operator: "between", value: [read(from), read(to)] };
  if (from) return { operator: isDate ? "from" : "at-least", value: read(from) };
  if (to) return { operator: isDate ? "until" : "at-most", value: read(to) };
  return null;
}

/** The ends the right way round: from the smaller to the larger one. */
export function orderedRange(kind: QueryField["kind"], [from, to]: RangeText): RangeText {
  const isReversed = kind === "date" ? from > to : Number(from) > Number(to);
  return from && to && isReversed ? [to, from] : [from, to];
}

/** The condition for a value that a field's own editor gives. */
export function editorFilter(
  { kind, multiple, operators }: Pick<QueryField, "kind" | "multiple" | "operators">,
  value: unknown,
): FilterValue | null {
  const isNothing = listOf(value).every((one) => one === null || one === undefined || one === "");
  if (isNothing) return null;
  if (Array.isArray(value) && (kind === "date" || kind === "number")) {
    return rangeFilter(kind, [textOf(value[0]), textOf(value[1])]);
  }
  const [first] = operators ?? [];
  const own = typeof first === "object" ? first.value : first;
  return { operator: own ?? (multiple ? "include" : kind === "text" ? "contains" : "is"), value };
}
