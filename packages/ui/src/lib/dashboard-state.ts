import { readConditionText, writeConditionText } from "./address-conditions.js";
import {
  type DatePresetOption,
  dateRangePresets,
  type PeriodBucket,
  type PeriodSelection,
} from "./date-periods.js";
import { type DateRange, isPlainDate, orderDateRange } from "./date-utils.js";
import type { QueryCondition, QueryField } from "./query-conditions.js";

/*
 * The period, the filters and the chosen marks of a page as the query of its address. Kept free of
 * "use client": a server reads a link with the same functions as the browser.
 *
 *   const state = parseDashboardState(await searchParams, options);
 *   const href = "/sales" + dashboardStateToQuery({ filters }, options);
 */

/** The value of a PeriodPicker: a preset or dates, the comparison and the step of a chart. */
export type DashboardPeriod = PeriodSelection & { bucket?: PeriodBucket | undefined };

export interface DashboardState {
  period: DashboardPeriod;
  /** At most one for each field, in the order of the fields. Each has the field's id as its own. */
  filters: readonly QueryCondition[];
  /** Marks that people chose on the page, such as a bar of a chart. */
  selection: Readonly<Record<string, string>>;
}

/** Some of a state. What isn't given stays as it is, or is the default where there was nothing. */
export type DashboardChange = { [Part in keyof DashboardState]?: DashboardState[Part] | undefined };

/** What a link says that nobody knows any more. */
export interface DashboardDropped {
  /** Its name in the address without the prefix: "period", "compare", "bucket", "mark" or a field's. */
  name: string;
  /** What people read for it: the label of the field, or else the name. */
  label: string;
  /** What the link says there, cut after 60 signs. It comes from whoever wrote the link. */
  text: string;
}

export interface DashboardOptions {
  /** What people can filter by: the same fields as for `FilterBar` and `testQuery`. */
  fields: readonly QueryField[];
  /** What the page begins with. It never stands in the address. Default: the last 30 days. */
  defaults?: DashboardChange | undefined;
  /** Periods of your own beside `dateRangePresets`. */
  presets?: readonly DatePresetOption[] | undefined;
  /** Stands before every name in the address, so that two on a page keep apart: `"sales-"`. */
  prefix?: string | undefined;
}

/** The query of an address: its text, a `URLSearchParams`, or the object that Next.js gives a page. */
export type DashboardSearch =
  string | URLSearchParams | Readonly<Record<string, string | readonly string[] | undefined>>;

export interface DashboardQueryOptions extends DashboardOptions {
  /** The query as it is now. What it says of other things than this dashboard is kept, and comes first. */
  search?: DashboardSearch | undefined;
}

/** The texts of each parameter, by its name without the prefix. None: it isn't in the address. */
export type DashboardTexts = Readonly<Record<string, readonly string[]>>;

const clash = /^_*(-|(period|compare|bucket|mark)$)/;
/** A field that is called "period" gets a line before its name. */
const nameOf = (id: string) => (clash.test(id) ? `_${id}` : id);

/** Every parameter of a dashboard, in the order of its address. */
export function dashboardParams(fields: readonly QueryField[]): string[] {
  const filters = fields.flatMap(({ id }) => [nameOf(id), `-${nameOf(id)}`]);
  return ["period", "compare", "bucket", ...filters, "mark"];
}

const isKnownPreset = (id: string, presets: readonly DatePresetOption[] = []) =>
  [...presets, ...dateRangePresets].some((preset) => preset.id === id);

/** "2026-01-01..2026-01-31", where one side may be open. */
function readDates(text: string): DateRange | undefined {
  const [start = "", end, more] = text.split("..");
  if (end === undefined || more !== undefined || !(start || end)) return undefined;
  if ((start && !isPlainDate(start)) || (end && !isPlainDate(end))) return undefined;
  return orderDateRange({ start: start || null, end: end || null });
}

function writeDates(range: DateRange) {
  const { start, end } = orderDateRange(range);
  return `${start ?? ""}..${end ?? ""}`;
}

const comparisons = ["none", "previous-period", "previous-year", "same-weekdays"];
const buckets = ["", "hour", "day", "week", "month"];

const periodTexts = (period: DashboardPeriod) => {
  const { compare = "none", bucket = "" } = period;
  return {
    period: "preset" in period ? period.preset : writeDates(period),
    compare: typeof compare === "object" ? writeDates(compare) : compare,
    bucket,
  };
};

const usualPeriod: DashboardPeriod = { preset: "last-30-days" };

/** Options in the order of the field and each once, so that one choice has one address. */
function inOrder({ kind, options }: QueryField, value: unknown): unknown {
  if (kind !== "choice" || !Array.isArray(value)) return value;
  const chosen = new Set(value);
  return options
    ? options.flatMap((each) => (chosen.has(each.value) ? each.value : []))
    : [...chosen];
}

/** The filter of a field as a text. Of several that are whole the newest counts, which is the last. */
const filterText = (filters: DashboardState["filters"] = [], field: QueryField) =>
  filters
    .flatMap(({ field: id, operator, value }) => {
      const whole = id === field.id && { operator, value: inOrder(field, value) };
      return (whole && writeConditionText(whole, field)) || [];
    })
    .at(-1);

/** "row:7,chart:north": one parameter, as some routers write a list of them in a way of their own. */
const writeMarks = (selection: DashboardState["selection"] = {}) =>
  Object.entries(selection)
    .sort(([a], [b]) => (a < b ? -1 : 1))
    .map((pair) => pair.map((part) => part.replace(/[%,:]/g, encodeURIComponent)).join(":"))
    .join(",");

/** The texts that stand for a state, those at the default left out. */
export function dashboardTexts(
  state: DashboardChange,
  { fields, defaults = {} }: DashboardOptions,
): DashboardTexts {
  const texts: Record<string, string[]> = {};
  const usual = periodTexts(defaults.period ?? usualPeriod);
  const now = periodTexts(state.period ?? defaults.period ?? usualPeriod);
  for (const name of ["period", "compare", "bucket"] as const) {
    texts[name] = now[name] === usual[name] ? [] : [now[name]];
  }
  for (const field of fields) {
    const before = filterText(defaults.filters, field);
    const after = filterText(state.filters ?? defaults.filters, field);
    const same = before?.text === after?.text && before?.isNot === after?.isNot;
    const name = nameOf(field.id);
    // A default that was taken away has to be said: an empty text.
    texts[name] = same || after?.isNot ? [] : [after?.text ?? ""];
    texts[`-${name}`] = !same && after?.isNot ? [after.text] : [];
  }
  const marks = writeMarks(state.selection ?? defaults.selection);
  texts.mark = marks === writeMarks(defaults.selection) ? [] : [marks];
  return texts;
}

/** The state that some texts stand for, and what of them nobody knows any more. */
export function dashboardFromTexts(
  texts: DashboardTexts,
  { fields, defaults = {}, presets }: DashboardOptions,
): DashboardState & { dropped: readonly DashboardDropped[] } {
  const dropped: DashboardDropped[] = [];
  const lose = (name: string, label: string, parts: readonly string[]) => {
    const signs = [...parts.filter(Boolean).join(", ")];
    const text = signs.length > 60 ? `${signs.slice(0, 60).join("")}…` : signs.join("");
    if (text) dropped.push({ name, label, text });
  };

  const usual = periodTexts(defaults.period ?? usualPeriod);
  const textOf = (name: keyof typeof usual, isGood: (text: string) => boolean) => {
    const [text, ...more] = texts[name] ?? [];
    const good = text !== undefined && isGood(text);
    lose(name, name, good ? more : [text ?? "", ...more]);
    return good ? text : usual[name];
  };
  const isDates = (text: string) => readDates(text) !== undefined;
  const periodText = textOf("period", (text) => isKnownPreset(text, presets) || isDates(text));
  const compare = textOf("compare", (text) => comparisons.includes(text) || isDates(text));
  const bucket = textOf("bucket", (text) => buckets.includes(text));
  const period = {
    ...(readDates(periodText) ?? { preset: periodText }),
    ...(compare !== "none" && { compare: readDates(compare) ?? compare }),
    ...(bucket && { bucket }),
  } as DashboardPeriod;

  const filters = fields.flatMap((field): QueryCondition[] => {
    const { id, kind, label } = field;
    const read = (isNot: boolean, text: string) => {
      const said = readConditionText(isNot, text, field);
      if (said.condition) return said;
      // Two words without quotes, as a hand or a form writes them, are a text or an option too.
      const { condition } = readConditionText(isNot, `"${text.replace(/["\\]/g, "\\$&")}"`, field);
      return text && condition?.value ? { condition, lost: "" } : said;
    };
    const name = nameOf(id);
    const [is = [], not = []] = [texts[name], texts[`-${name}`]];
    const isNot = not.length > 0;
    const [first, ...more] = isNot ? not : is;
    let condition: QueryCondition | undefined;
    if (first !== undefined) {
      // A form without script says country=de&country=it.
      const said = read(isNot, kind === "choice" ? [first, ...more].join(",") : first);
      lose(name, label, [said.lost, ...(kind === "choice" ? [] : more), ...(isNot ? is : [])]);
      condition = said.condition;
      // An empty text: the default was taken away.
      if (!condition && !said.lost) return [];
    }
    if (!condition) {
      const text = filterText(defaults.filters, field);
      condition = text && read(text.isNot, text.text).condition;
    }
    if (!condition) return [];
    const { operator, value } = condition;
    return [
      { id, field: id, operator, ...("value" in condition && { value: inOrder(field, value) }) },
    ];
  });

  let selection = defaults.selection ?? {};
  const [marks, ...more] = texts.mark ?? [];
  if (marks !== undefined) {
    const pairs = marks.split(",").flatMap((mark) => {
      try {
        const [key, value, rest] = mark.split(":").map(decodeURIComponent);
        if (key && value !== undefined && rest === undefined) return [[key, value]];
      } catch {
        // A broken sign: dropped below.
      }
      more.push(mark);
      return [];
    });
    if (pairs.length > 0 || !more.some(Boolean)) selection = Object.fromEntries(pairs);
    lose("mark", "mark", more);
  }
  return { period, filters, selection, dropped };
}

function paramsOf(search: DashboardSearch): URLSearchParams {
  if (typeof search === "string" || search instanceof URLSearchParams) {
    return new URLSearchParams(search);
  }
  const params = new URLSearchParams();
  for (const [name, value] of Object.entries(search)) {
    for (const each of value === undefined ? [] : [value].flat()) params.append(name, each);
  }
  return params;
}

/** The texts of the dashboard's parameters in a query. */
export function dashboardTextsIn(
  search: DashboardSearch,
  { fields, prefix = "" }: DashboardOptions,
): DashboardTexts {
  const params = paramsOf(search);
  return Object.fromEntries(
    dashboardParams(fields).map((name) => [name, params.getAll(prefix + name)]),
  );
}

/** The state of a link, on a server too. What nobody knows is in `dropped`, and counts as default. */
export function parseDashboardState(
  search: DashboardSearch,
  options: DashboardOptions,
): DashboardState & { dropped: readonly DashboardDropped[] } {
  return dashboardFromTexts(dashboardTextsIn(search, options), options);
}

/** The query of a state for a link: `"?period=last-7-days&country=de"`, or `""` for the defaults. */
export function dashboardStateToQuery(
  state: DashboardChange,
  { search = "", ...options }: DashboardQueryOptions,
): string {
  const { fields, prefix = "" } = options;
  const texts = dashboardTexts(state, options);
  const params = paramsOf(search);
  for (const name of dashboardParams(fields)) {
    params.delete(prefix + name);
    for (const text of texts[name] ?? []) params.append(prefix + name, text);
  }
  // Signs that may stand in a query as they are, and are easier to read so.
  const query = params.toString().replace(/%(?:2C|3A|2F|40)/g, decodeURIComponent);
  return query && `?${query}`;
}
