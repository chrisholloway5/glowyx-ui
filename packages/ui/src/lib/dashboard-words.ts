import type { DashboardOptions, DashboardState } from "./dashboard-state.js";
import { formatDateRange } from "./date-format.js";
import { dateRangePresets } from "./date-periods.js";
import { type QueryWords, queryToText } from "./query-conditions.js";

/*
 * What a dashboard's period and filters say in a sentence. Kept free of "use client": a server
 * names a page with it.
 */

/** The words of `describe()`. */
export interface DashboardStateLabels {
  /** Names of periods by their id. Default: the labels of `dateRangePresets` and `presets`. */
  presets: Readonly<Record<string, string>>;
  /** Before the dates of a period nobody named. */
  comparisons: Readonly<Record<"previous-period" | "previous-year" | "same-weekdays", string>>;
  /** Default "compared with the period before". */
  comparedWith: (what: string) => string;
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
  not: (what) => `not ${what}`,
  conditions: {},
};

export interface DescribeDashboardOptions extends Pick<DashboardOptions, "schema" | "presets"> {
  /** For numbers, dates and lists. Default "en-US". */
  locale?: Intl.LocalesArgument | undefined;
  labels?: Partial<DashboardStateLabels> | undefined;
}

/** "Last 30 days, Germany, on phones": the period, the comparison and the filters of a state. */
export function describeDashboardState(
  state: Pick<DashboardState, "period" | "filters">,
  options: DescribeDashboardOptions,
): string {
  const { schema, locale = "en-US" } = options;
  const words = { ...english, ...options.labels };
  const list = (parts: string[], type: "disjunction" | "unit") =>
    new Intl.ListFormat(locale, { type, style: "short" }).format(parts);
  const { period } = state;
  const said: string[] = [];
  if ("preset" in period) {
    const preset = [...(options.presets ?? []), ...dateRangePresets].find(
      ({ id }) => id === period.preset,
    );
    said.push(words.presets[period.preset] ?? preset?.label ?? period.preset);
  } else said.push(formatDateRange(period, { locale }));
  const { compare = "none" } = period;
  if (compare !== "none") {
    const what =
      typeof compare === "object"
        ? formatDateRange(compare, { locale })
        : words.comparisons[compare];
    said.push(words.comparedWith(what));
  }
  for (const condition of state.filters) {
    const { kind, label = condition.field, names, values } = schema[condition.field] ?? {};
    if (kind === "options" && /^is(-not)?$/.test(condition.operator)) {
      const what = list(
        [condition.value].flat().map((value) => names?.[String(value)] ?? String(value)),
        "disjunction",
      );
      said.push(condition.operator === "is" ? what : words.not(what));
    } else {
      const asField = {
        id: condition.field,
        label: label ?? condition.field,
        kind: kind === "options" ? "choice" : (kind ?? "text"),
        ...(values && {
          options: values.map((value) => ({ value, label: names?.[value] ?? value })),
        }),
      } as const;
      said.push(queryToText(condition, [asField], { locale, words: words.conditions }));
    }
  }
  return list(said, "unit");
}
