import {
  type DatePresetOption,
  dateRangePresets,
  type PeriodBucket,
  type PeriodSelection,
} from "./date-periods.js";
import { isPlainDate } from "./date-utils.js";
import {
  conditionsToSearch,
  isConditionComplete,
  type QueryCondition,
  type QueryField,
  searchToConditions,
} from "./query-conditions.js";

/*
 * The period, the filters and the chosen marks of a page as the query of its address. Kept free of
 * "use client": a server reads a link with the same functions as the browser.
 *
 *   const state = parseDashboardState(await searchParams, options);
 *   const href = "/sales" + dashboardStateToQuery({ filters }, options);
 */

/** What a filter holds: one of a few texts, a number, a day or any text. */
export interface DashboardField {
  kind: "options" | "number" | "date" | "text";
  /** The values that "options" may have. Without them any is taken. */
  values?: readonly string[] | undefined;
  /** What people read for the field. Default: its name. */
  label?: string | undefined;
  /** What people read for a value: `{ de: "Germany", phone: "on phones" }`. */
  names?: Readonly<Record<string, string>> | undefined;
}

export type DashboardSchema = Readonly<Record<string, DashboardField>>;

/** The value of a PeriodPicker: a preset or dates, the comparison and the step of a chart. */
export type DashboardPeriod = PeriodSelection & { bucket?: PeriodBucket | undefined };

export interface DashboardState {
  period: DashboardPeriod;
  /** At most one for each field of the schema, in its order. Each has the field's name as its id. */
  filters: readonly QueryCondition[];
  /** Marks that people chose on the page, such as a bar of a chart. */
  selection: Readonly<Record<string, string>>;
}

export interface DashboardOptions {
  /** The names of the filters and what each holds. */
  schema: DashboardSchema;
  /** What the page begins with. It never stands in the address. Default: the last 30 days. */
  defaults?: Partial<DashboardState> | undefined;
  /** Periods of your own beside `dateRangePresets`. */
  presets?: readonly DatePresetOption[] | undefined;
}

/** The query of an address: its text, a `URLSearchParams`, or the object that Next.js gives a page. */
export type DashboardSearch =
  string | URLSearchParams | Readonly<Record<string, string | readonly string[] | undefined>>;

/** The texts of each parameter. None: it isn't in the address. */
export type DashboardTexts = Readonly<Record<string, readonly string[]>>;

const fixed = ["period", "compare", "bucket", "mark"] as const;
const clash = /^_*(-|(period|compare|bucket|mark)$)/;
/** A field that is called "period" gets a line before its name. */
const nameOf = (id: string) => (clash.test(id) ? `_${id}` : id);

/** Every parameter of a dashboard, in the order of its address. */
export function dashboardParams(schema: DashboardSchema): string[] {
  const filters = Object.keys(schema).flatMap((id) => [nameOf(id), `-${nameOf(id)}`]);
  return [...fixed.slice(0, 3), ...filters, fixed[3]];
}

const queryField = (id: string, { kind, values, names }: DashboardField): QueryField => ({
  id,
  label: id,
  kind: kind === "options" ? "choice" : kind,
  ...(values && { options: values.map((value) => ({ value, label: names?.[value] ?? value })) }),
});

/** A condition as the text of a parameter, or `undefined` while it isn't whole. */
function writeFilter(
  { operator, value }: Pick<QueryCondition, "operator" | "value">,
  field: QueryField,
): { isNot: boolean; text: string } | undefined {
  const plain = { ...field, id: "x" };
  const condition = { id: "x", field: "x", operator, value };
  if (!isConditionComplete(condition, [plain])) return undefined;
  const said = conditionsToSearch([condition]);
  const isNot = said.startsWith("-");
  return { isNot, text: said.slice(isNot ? 3 : 2) };
}

/** The one condition that a text says, or `undefined` for none or more. */
function readFilter(isNot: boolean, text: string, field: QueryField) {
  const one = (part: string) => {
    const { conditions, rest } = searchToConditions(`${isNot ? "-" : ""}x:${part}`, [
      { ...field, id: "x" },
    ]);
    return rest || conditions.length !== 1 ? undefined : conditions[0];
  };
  const whole = one(text);
  if (whole || field.kind !== "choice") return { condition: whole, lost: whole ? "" : text };
  // An option that is gone takes only itself away.
  const parts = text.match(/(?:"(?:\\.|[^"\\])*"|[^,"])+/g) ?? [];
  const good = parts.filter((part) => one(part));
  return {
    condition: good.length > 0 ? one(good.join(",")) : undefined,
    lost: parts.filter((part) => !good.includes(part)).join(",") || text,
  };
}

const isKnownPreset = (id: string, presets: readonly DatePresetOption[] = []) =>
  [...presets, ...dateRangePresets].some((preset) => preset.id === id);

/** "2026-01-01..2026-01-31", where one side may be open. */
function readDates(text: string): { start: string | null; end: string | null } | undefined {
  const [start = "", end, more] = text.split("..");
  if (end === undefined || more !== undefined || !(start || end)) return undefined;
  if ((start && !isPlainDate(start)) || (end && !isPlainDate(end))) return undefined;
  return { start: start || null, end: end || null };
}

const writeDates = ({ start, end }: { start: string | null; end: string | null }) =>
  `${start ?? ""}..${end ?? ""}`;

const comparisons = ["none", "previous-period", "previous-year", "same-weekdays"];
const buckets = ["hour", "day", "week", "month"];

const periodTexts = (period: DashboardPeriod) => {
  const { compare = "none", bucket = "" } = period;
  return {
    period: "preset" in period ? period.preset : writeDates(period),
    compare: typeof compare === "object" ? writeDates(compare) : compare,
    bucket,
  };
};

const start: DashboardPeriod = { preset: "last-30-days" };

/** The texts that stand for a state, those at the default left out. */
export function dashboardTexts(
  state: Partial<DashboardState>,
  { schema, defaults = {} }: DashboardOptions,
): DashboardTexts {
  const texts: Record<string, string[]> = {};
  const usual = periodTexts(defaults.period ?? start);
  const now = periodTexts(state.period ?? defaults.period ?? start);
  for (const name of ["period", "compare", "bucket"] as const) {
    texts[name] = now[name] === usual[name] ? [] : [now[name]];
  }
  for (const [id, field] of Object.entries(schema)) {
    const as = queryField(id, field);
    const write = (filters: DashboardState["filters"] = []) => {
      const condition = filters.find((each) => each.field === id);
      return condition && writeFilter(condition, as);
    };
    const before = write(defaults.filters);
    const after = write(state.filters ?? defaults.filters);
    const same = before?.text === after?.text && before?.isNot === after?.isNot;
    const name = nameOf(id);
    // A default that was taken away has to be said: an empty text.
    texts[name] = same || after?.isNot ? [] : after ? [after.text] : [""];
    texts[`-${name}`] = !same && after?.isNot ? [after.text] : [];
  }
  const marks = (selection: DashboardState["selection"] = {}) =>
    Object.entries(selection)
      .sort(([a], [b]) => (a < b ? -1 : 1))
      .map(([key, value]) => `${encodeURIComponent(key)}:${value}`);
  const chosen = marks(state.selection ?? defaults.selection);
  const same = JSON.stringify(chosen) === JSON.stringify(marks(defaults.selection));
  texts.mark = same ? [] : chosen.length > 0 ? chosen : [""];
  return texts;
}

/** The state that some texts stand for, and what of them nobody knows any more. */
export function dashboardFromTexts(
  texts: DashboardTexts,
  options: DashboardOptions,
): DashboardState & { dropped: string[] } {
  const { schema, defaults = {}, presets } = options;
  const dropped: string[] = [];
  const lose = (label: string, text: string) => dropped.push(`${label}: ${text}`);
  const usual = periodTexts(defaults.period ?? start);
  const textOf = (name: "period" | "compare" | "bucket", isGood: (text: string) => boolean) => {
    const [text] = texts[name] ?? [];
    if (text === undefined) return usual[name];
    if (isGood(text)) return text;
    lose(name, text);
    return usual[name];
  };

  const periodText = textOf(
    "period",
    (text) => isKnownPreset(text, presets) || readDates(text) !== undefined,
  );
  const compare = textOf(
    "compare",
    (text) => comparisons.includes(text) || readDates(text) !== undefined,
  );
  const bucket = textOf("bucket", (text) => text === "" || buckets.includes(text));
  const period = {
    ...(readDates(periodText) ?? { preset: periodText }),
    ...(compare !== "none" && { compare: readDates(compare) ?? compare }),
    ...(bucket && { bucket }),
  } as DashboardPeriod;

  const filters: QueryCondition[] = [];
  for (const [id, field] of Object.entries(schema)) {
    const as = queryField(id, field);
    const name = nameOf(id);
    const [not] = texts[`-${name}`] ?? [];
    const [is] = texts[name] ?? [];
    const isNot = not !== undefined;
    let text = not ?? is;
    if (text === undefined) {
      const usual = defaults.filters?.find((each) => each.field === id);
      const written = usual && writeFilter(usual, as);
      if (!written) continue;
      text = written.text;
      const { condition } = readFilter(written.isNot, text, as);
      if (condition) filters.push({ ...condition, id, field: id });
      continue;
    }
    const { condition, lost } = readFilter(isNot, text, as);
    if (condition) filters.push({ ...condition, id, field: id });
    if (lost) lose(field.label ?? id, lost);
  }

  let selection = defaults.selection ?? {};
  if (texts.mark?.length) {
    const pairs = texts.mark.filter(Boolean).flatMap((mark) => {
      const [, key, value = ""] = /^([^:]+):([\s\S]*)$/.exec(mark) ?? [];
      try {
        if (key !== undefined) return [[decodeURIComponent(key), value]];
      } catch {
        // A broken sign: dropped below.
      }
      lose("mark", mark);
      return [];
    });
    selection = Object.fromEntries(pairs);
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
export function dashboardTextsIn(search: DashboardSearch, schema: DashboardSchema): DashboardTexts {
  const params = paramsOf(search);
  return Object.fromEntries(dashboardParams(schema).map((name) => [name, params.getAll(name)]));
}

/** The state of a link, on a server too. What nobody knows is in `dropped`, and counts as default. */
export function parseDashboardState(
  search: DashboardSearch,
  options: DashboardOptions,
): DashboardState & { dropped: string[] } {
  return dashboardFromTexts(dashboardTextsIn(search, options.schema), options);
}

/** The query of a state for a link: `"?period=last-7-days&country=de"`, or `""` for the defaults. */
export function dashboardStateToQuery(
  state: Partial<DashboardState>,
  options: DashboardOptions,
): string {
  const texts = dashboardTexts(state, options);
  const parts = dashboardParams(options.schema).flatMap((name) =>
    (texts[name] ?? []).map((text) =>
      // Signs that may stand in a query as they are, and are easier to read so.
      new URLSearchParams([[name, text]])
        .toString()
        .replace(/%(?:2C|3A|2F|40)/g, decodeURIComponent),
    ),
  );
  return parts.length > 0 ? `?${parts.join("&")}` : "";
}
