import type { DashboardChange, DashboardOptions } from "./dashboard-state.js";
import { formatDateRange } from "./date-format.js";
import { dateRangePresets } from "./date-periods.js";
import { type QueryWords, queryToText } from "./query-conditions.js";

/*
 * What a dashboard's period and filters say in a sentence. Kept free of "use client": a server
 * names a page with it.
 */

/** The words of `describe()`. */
export interface DashboardStateLabels {
  /** Names of periods by their id. Default: the labels of `presets` and `dateRangePresets`. */
  presets: Readonly<Record<string, string>>;
  /** What a period is compared with. Default "the period before" and its like. */
  comparisons: Readonly<Record<"previous-period" | "previous-year" | "same-weekdays", string>>;
  /** Default "compared with the period before". */
  comparedWith: (what: string) => string;
  /**
   * What to say for an option where its label alone says too little: `{ device: { phone: "on phones" } }`.
   * Default: the option's label.
   */
  values: Readonly<Record<string, Readonly<Record<string, string>>>>;
  /** In place of four options and more. Default "Country: 12 chosen", or "Country: 12 left out". */
  chosen: (count: number, field: string, isNot: boolean) => string;
  /** Default "not Germany". */
  not: (what: string) => string;
  /** The words of the conditions on numbers, days and texts. */
  conditions: QueryWords;
}

const english: DashboardStateLabels = {
  presets: {},
  comparisons: {
    "previous-period": "the period before",
    "previous-year": "the year before",
    "same-weekdays": "the same weekdays a year before",
  },
  comparedWith: (what) => `compared with ${what}`,
  values: {},
  chosen: (count, field, isNot) =>
    `${field}: ${count.toLocaleString("en-US")} ${isNot ? "left out" : "chosen"}`,
  not: (what) => `not ${what}`,
  conditions: {},
};

export interface DescribeDashboardOptions
  extends Partial<Pick<DashboardOptions, "fields" | "presets">> {
  /** For numbers, dates and lists. Default "en-US". */
  locale?: Intl.LocalesArgument | undefined;
  labels?: Partial<DashboardStateLabels> | undefined;
}

/**
 * "Last 30 days, Germany, on phones": the period, the comparison and the filters. What isn't given
 * isn't said, so `{ filters }` names the filters alone.
 */
export function describeDashboardState(
  { period, filters = [] }: DashboardChange,
  options: DescribeDashboardOptions = {},
): string {
  const { fields = [], presets = [], locale = "en-US" } = options;
  const words = { ...english, ...options.labels };
  const list = (parts: readonly string[], type: "disjunction" | "unit") =>
    new Intl.ListFormat(locale, { type, style: "short" }).format(parts);
  const said: string[] = [];
  if (period) {
    if ("preset" in period) {
      const preset = [...presets, ...dateRangePresets].find(({ id }) => id === period.preset);
      said.push(words.presets[period.preset] ?? preset?.label ?? period.preset);
    } else said.push(formatDateRange(period, { locale }));
    const { compare = "none" } = period;
    if (compare !== "none") {
      const isDates = typeof compare === "object";
      const what = isDates ? formatDateRange(compare, { locale }) : words.comparisons[compare];
      said.push(words.comparedWith(what));
    }
  }
  for (const condition of filters) {
    const { operator, value } = condition;
    const field = fields.find(({ id }) => id === condition.field);
    const isChoice = field?.kind === "choice" && !field.describe;
    if (isChoice && /^(is|include|is-not|exclude)$/.test(operator)) {
      const own = new Map(Object.entries(words.values[field.id] ?? {}));
      const names = [value].flat().map((each) => {
        const label = field.options?.find((option) => option.value === each)?.label;
        return own.get(String(each)) ?? label ?? String(each);
      });
      const isNot = operator !== "is" && operator !== "include";
      const some = list(names, "disjunction");
      if (names.length > 3) said.push(words.chosen(names.length, field.label, isNot));
      else said.push(isNot ? words.not(some) : some);
    } else said.push(queryToText(condition, fields, { locale, words: words.conditions }));
  }
  return list(said, "unit");
}
