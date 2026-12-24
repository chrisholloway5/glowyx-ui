import { formatTime, readTime, type TimeValue, timeUnit } from "./chart-time.js";
import { labelOf, readValue, valueFormat } from "./chart-utils.js";

// What Small Multiples works out before it draws: which rows and groups there are, in which order, and how many panels
// stand side by side at which width.

/** One panel: its name, and for each series one value for each row. */
export interface PanelGroup {
  name: string;
  values: readonly (readonly (number | null)[])[];
}

export interface PanelData {
  /** The rows of all panels: one for each place on the index axis that any group has. */
  rows: readonly object[];
  /** What the rows are called. */
  names: readonly string[];
  groups: readonly PanelGroup[];
}

type Row = Readonly<Record<string, unknown>>;

const idOf = (field: unknown) =>
  field instanceof Date ? String(field.getTime()) : String(field ?? "");

/**
 * Sorts the rows of the data into groups that all have the same rows. A place that a group lacks is null in it. Of two
 * rows of a group at one place the later one counts.
 *
 * On an axis of names a place that only a later group has goes where that group has it: between Jan and Mar, and not
 * after Dec.
 */
export function splitGroups(
  data: readonly object[],
  {
    index,
    groupKey,
    keys,
    kind,
    locale,
    timeZone,
  }: {
    index: string;
    groupKey: string;
    keys: readonly string[];
    kind: "label" | "time" | "number";
    locale: Intl.LocalesArgument;
    timeZone: string;
  },
): PanelData {
  const byGroup = new Map<string, Map<string, object>>();
  const first = new Map<string, object>();
  const order: string[] = [];
  const last = new Map<string, number>();
  for (const row of data) {
    const group = labelOf(row, groupKey);
    const id = idOf((row as Row)[index]);
    const own = byGroup.get(group) ?? new Map<string, object>();
    byGroup.set(group, own.set(id, row));
    let at = (last.get(group) ?? -1) + 1;
    if (!first.has(id)) {
      first.set(id, row);
      order.splice(at, 0, id);
    } else if (order[at] !== id) at = order.indexOf(id);
    last.set(group, at);
  }

  const field = (id: string) => (first.get(id) as Row)[index] as TimeValue;
  let names: string[];
  if (kind === "label") names = order.map((id) => labelOf(first.get(id) as object, index));
  else {
    const read = (id: string) => {
      const at = kind === "time" ? readTime(field(id), timeZone) : Number(field(id));
      return at === null || Number.isNaN(at) ? Number.POSITIVE_INFINITY : at;
    };
    const places = new Map(order.map((id) => [id, read(id)]));
    const placeOf = (id: string) => places.get(id) as number;
    order.sort((a, b) => (placeOf(a) === placeOf(b) ? 0 : placeOf(a) - placeOf(b)));
    const unit = kind === "time" ? timeUnit([...places.values()], timeZone) : null;
    const numbers = valueFormat(locale, { maximumFractionDigits: 6 });
    names = order.map((id) => {
      const at = placeOf(id);
      if (at === Number.POSITIVE_INFINITY) return String(field(id) ?? "");
      return unit ? formatTime(at, unit, locale, timeZone) : numbers.format(at);
    });
  }

  return {
    rows: order.map((id) => first.get(id) as object),
    names,
    groups: [...byGroup].map(([name, own]) => ({
      name,
      values: keys.map((key) =>
        order.map((id) => {
          const row = own.get(id);
          return row ? readValue(row, key) : null;
        }),
      ),
    })),
  };
}

/** How the panels follow each other. The last two go by the first series, and a group without a value comes last. */
export type PanelOrder = "given" | "name" | "last" | "change";

export function orderGroups(
  groups: readonly PanelGroup[],
  order: PanelOrder,
  locale: Intl.LocalesArgument,
): readonly PanelGroup[] {
  if (order === "given") return groups;
  if (order === "name") {
    const { compare } = new Intl.Collator(locale as string, { numeric: true });
    return [...groups].sort((a, b) => compare(a.name, b.name));
  }
  const weight = new Map(
    groups.map((group) => {
      const known = (group.values[0] ?? []).filter((value) => value !== null);
      const end = known[known.length - 1];
      if (end === undefined) return [group, Number.NEGATIVE_INFINITY];
      return [group, order === "last" ? end : end - (known[0] as number)];
    }),
  );
  const of = (group: PanelGroup) => weight.get(group) as number;
  return [...groups].sort((a, b) => (of(a) === of(b) ? 0 : of(b) - of(a)));
}

/** The room between two panels. */
const GAP = "1.5rem";
/** Most panels side by side where nobody says how many. */
const MOST = 8;

/**
 * The styles that put as many panels into a row as fit, each at least `minWidth` wide, and say which of them write an
 * axis: the first of each row the values, and the last of each column the names of the rows. Those are the last ones of
 * the list, as many as there are columns, whether the last row is full or not.
 *
 * It is a style of its own because only the browser knows the width, and a script would move the axes after the first
 * paint. There is no `& < > " '` in it, which React 18 would write as something else.
 */
export function panelStyles(
  count: number,
  columns: number | "auto",
  minWidth: string,
  everyAxis: boolean,
): { name: string; css: string } {
  const least = /^[\w.%+*/() -]+$/.test(minWidth) ? minWidth : "10rem";
  const most = Math.max(1, Math.min(count, columns === "auto" ? MOST : Math.floor(columns) || 1));
  const name = `glowyx-panels-${most}-${least.replace(/\W+/g, "-")}${everyAxis ? "-own" : ""}`;
  const axis = (which: "value" | "index") => `[data-slot=small-multiples-${which}-axis]`;
  const seen = "{visibility:visible}";
  const widthOf = (n: number) => `(min-width:calc(${n} * (${least}) + ${n - 1} * ${GAP}))`;
  const rules = Array.from({ length: most }, (_, i) => {
    const n = i + 1;
    const when = [
      ...(n > 1 ? [widthOf(n)] : []),
      ...(n < most ? [`(not ${widthOf(n + 1)})`] : []),
    ].join(" and ");
    const body = [
      `.${name} ul{grid-template-columns:repeat(${n},minmax(0,1fr))}`,
      `.${name} li:nth-last-child(-n + ${n}) ${axis("index")}${seen}`,
      ...(everyAxis ? [] : [`.${name} li:nth-child(${n}n + 1) ${axis("value")}${seen}`]),
    ].join("");
    return when ? `@container ${name} ${when}{${body}}` : body;
  });
  return {
    name,
    css: [
      `.${name}{container:${name} / inline-size}`,
      `.${name} ul{display:grid;gap:${GAP}}`,
      `.${name} ${axis("index")}{visibility:hidden}`,
      ...(everyAxis ? [] : [`.${name} ${axis("value")}{visibility:hidden}`]),
      ...rules,
    ].join("\n"),
  };
}
