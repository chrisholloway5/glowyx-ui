import {
  conditionsToSearch,
  isConditionComplete,
  type QueryCondition,
  type QueryField,
  searchToConditions,
} from "./query-conditions.js";
import {
  columnField,
  type DataColumn,
  type DataTableState,
  defaultTableState,
  leafColumns,
} from "./table-model.js";

/*
 * A table's state as the query of a web address: "status=paid,late&sort=-amount&page=3". Kept free of
 * "use client": a server reads the address with the same function as the browser.
 *
 *   const state = tableFromSearch(await searchParams, { columns, defaults });      // a page's server
 *   router.replace(`${pathname}?${tableToSearch(next, { columns, defaults })}`);   // onStateChange
 *   <a href={`/invoices?${tableToSearch({ filters }, { columns, defaults })}`}>    // a link
 */

/** The part of a table's state that an address holds. */
export type TableAddressState = Pick<
  DataTableState,
  "sort" | "filters" | "search" | "page" | "pageSize" | "hidden" | "order" | "pinned"
>;

export interface TableAddressOptions<Row = unknown> {
  /** The columns of the table. What the address says of any other is dropped. */
  columns: readonly DataColumn<Row>[];
  /** What the table begins with. It never stands in the address. The same for writing and reading. */
  defaults?: Partial<DataTableState> | undefined;
  /**
   * The page sizes that people can choose. No other is written or read, so nobody asks your server for
   * a million rows. Default: none, and the size stays out of the address.
   */
  pageSizes?: readonly DataTableState["pageSize"][] | undefined;
  /** Stands before every name in the address, so that two tables on a page keep apart: `"orders-"`. */
  prefix?: string | undefined;
}

export interface TableToSearchOptions<Row = unknown> extends TableAddressOptions<Row> {
  /** The query as it is now. What it says of other things than this table is kept, and comes first. */
  search?: TableSearch | undefined;
}

/** The query of an address: its text, a `URLSearchParams`, or the object that Next.js gives a page. */
export type TableSearch =
  string | URLSearchParams | Readonly<Record<string, string | readonly string[] | undefined>>;

/** The names an address has for what isn't a filter. A filter goes by the id of its column. */
const names = {
  search: "q",
  noFilters: "filters",
  sort: "sort",
  page: "page",
  size: "size",
  hidden: "hidden",
  order: "order",
  start: "pin-start",
  end: "pin-end",
} as const;

const own = new RegExp(`^_*(-|(${Object.values(names).join("|")})$)`);
/** A column that is called "page", or "-x" like the opposite of x, gets a line before its name. */
const filterName = (id: string) => (own.test(id) ? `_${id}` : id);

type Pair = [name: string, text: string];

function pairsOf(search: TableSearch): Pair[] {
  if (typeof search === "string" || search instanceof URLSearchParams) {
    return [...new URLSearchParams(search)];
  }
  return Object.entries(search).flatMap(([name, texts]) =>
    (typeof texts === "string" ? [texts] : (texts ?? [])).map((text): Pair => [name, text]),
  );
}

// ---- Lists of columns: "due,-amount". A comma or a first minus in an id has a backslash before it.

const writeId = (id: string) => id.replace(/[\\,]|^-/g, "\\$&");
const listTexts = (text: string) => text.match(/(?:\\[\s\S]|[^\\,])+/g) ?? [];
const readId = (text: string) => text.replace(/\\([\s\S])/g, "$1");

// ---- Filters. The words of query-conditions, with a name of the address in the place of the field's.

/** A field with a name that has no sign in it. */
const plainly = <Row>(field: QueryField<Row>): QueryField<Row> => ({ ...field, id: "x" });

/** The one condition that a text says, or `undefined` for none or more. */
function readCondition<Row>(isNot: boolean, text: string, field: QueryField<Row>) {
  const { conditions, rest } = searchToConditions(`${isNot ? "-" : ""}x:${text}`, [plainly(field)]);
  return rest || conditions.length !== 1 ? undefined : conditions[0];
}

function readFilter<Row>(isNot: boolean, text: string, field: QueryField<Row>) {
  const whole = readCondition(isNot, text, field);
  if (whole) return whole;
  // An option that is gone takes only itself away.
  const parts = [""];
  let isQuoted = false;
  for (const [sign] of text.matchAll(/\\[\s\S]|[\s\S]/g)) {
    if (sign === '"') isQuoted = !isQuoted;
    if (sign === "," && !isQuoted) parts.push("");
    else parts[parts.length - 1] += sign;
  }
  const good = parts.filter((part) => readCondition(isNot, part, field));
  return parts.length > 1 && good.length > 0
    ? readCondition(isNot, good.join(","), field)
    : undefined;
}

/** The day a `Date` is here, as everywhere else in a table. JSON would write the day it is in London. */
const plainDay = (value: unknown) =>
  value instanceof Date ? value.toLocaleDateString("sv") : value;

/** A condition as the text of a parameter, or `undefined` while it isn't whole. */
function writeFilter<Row>(
  { operator, value }: QueryCondition,
  field: QueryField<Row>,
): { isNot: boolean; text: string } | undefined {
  const condition: QueryCondition = {
    id: "x",
    field: "x",
    operator,
    value: Array.isArray(value) ? value.map(plainDay) : plainDay(value),
  };
  if (!isConditionComplete(condition, [plainly(field)])) return undefined;
  const said = conditionsToSearch([condition]);
  const isNot = said.startsWith("-");
  const text = said.slice(isNot ? 3 : 2);
  if (readCondition(isNot, text, field)?.operator === operator) return { isNot, text };
  // An operator that is new to this kind of field, whose short form would say something else.
  const json = JSON.stringify(condition.value) ?? "";
  return { isNot: false, text: `(${operator})"${json.replace(/["\\]/g, "\\$&")}"` };
}

// ---- The state.

function rulesOf<Row>({
  columns,
  defaults,
  pageSizes = [],
  prefix = "",
}: TableAddressOptions<Row>) {
  const leaves = leafColumns(columns);
  const start: DataTableState = { ...defaultTableState };
  for (const [slice, value] of Object.entries(defaults ?? {})) {
    if (value !== undefined) (start as unknown as Record<string, unknown>)[slice] = value;
  }
  const fields = new Map(
    leaves.flatMap((column) => {
      const field = columnField(column);
      return field ? [[prefix + filterName(column.id), field] as const] : [];
    }),
  );
  /** What people can sort by. What the app itself begins with is always good. */
  const sortable = new Set([
    ...leaves.filter((column) => column.sortable).map(({ id }) => id),
    ...start.sort.map(({ column }) => column),
  ]);
  const hideable = leaves.filter((column) => column.hideable !== false).map(({ id }) => id);
  return { leaves, start, fields, sortable, hideable, pageSizes, prefix };
}
type Rules<Row> = ReturnType<typeof rulesOf<Row>>;

/** Every part of a state as it stands in an address, those at their default included. */
function write<Row>(state: Partial<DataTableState>, rules: Rules<Row>) {
  const { start, fields, sortable, hideable, prefix } = rules;
  const { sort, filters, search, page, pageSize, hidden, order, pinned } = state;
  const list = (ids: readonly string[]) => ids.map(writeId).join(",");
  const said = (filters ?? start.filters).flatMap((condition): Pair[] => {
    const name = prefix + filterName(condition.field);
    const field = fields.get(name);
    const filter = field && writeFilter(condition, field);
    // The minus of "is not" stands before the name, or it would be one of the number's.
    return filter ? [[prefix + (filter.isNot ? "-" : "") + filterName(field.id), filter.text]] : [];
  });
  // Which column was hidden first makes no other table, so it makes no other address.
  const away = new Set(hidden ?? start.hidden);
  return {
    search: search ?? start.search,
    filters: said,
    sort: (sort ?? start.sort)
      .filter(({ column }) => sortable.has(column))
      .map(({ column, direction }) => (direction === "descending" ? "-" : "") + writeId(column))
      .join(","),
    page: String(page ?? start.page),
    size: String(pageSize ?? start.pageSize),
    hidden: list(hideable.filter((id) => away.has(id))),
    order: list(order ?? start.order),
    start: list((pinned ?? start.pinned).start),
    end: list((pinned ?? start.pinned).end),
  };
}

// A comma is as good as %2C there, and people can read it.
const toText = (pairs: readonly Pair[]) =>
  new URLSearchParams(pairs.map((pair) => [...pair])).toString().replaceAll("%2C", ",");

/**
 * Writes a table's state as the query of an address, without a "?": `"status=paid,late&sort=-amount"`.
 * What is at its default is left out, so an untouched table gives `""`. So are the selected and open
 * rows and the widths, which aren't worth sharing. The same state always gives the same text.
 */
export function tableToSearch<Row>(
  state: Partial<DataTableState>,
  { search = "", ...options }: TableToSearchOptions<Row>,
): string {
  const rules = rulesOf(options);
  const { fields, pageSizes, prefix } = rules;
  const now = write(state, rules);
  const usual = write({}, rules);

  const ours = new Set(Object.values(names).map((name) => prefix + name));
  const isOurs = (name: string) => {
    const plain = name.startsWith(`${prefix}-`) ? prefix + name.slice(prefix.length + 1) : name;
    return ours.has(name) || fields.has(plain);
  };
  const pairs = pairsOf(search).filter(([name]) => !isOurs(name));
  const add = (part: Exclude<keyof typeof now, "filters">) => {
    if (part === "size" && !pageSizes.map(String).includes(now.size)) return;
    if (now[part] !== usual[part]) pairs.push([prefix + names[part], now[part]]);
  };

  add("search");
  if (toText(now.filters) !== toText(usual.filters)) {
    pairs.push(
      ...(now.filters.length > 0 ? now.filters : [[prefix + names.noFilters, "none"] as Pair]),
    );
  }
  for (const part of ["sort", "page", "size", "hidden", "order", "start", "end"] as const)
    add(part);
  return toText(pairs);
}

/**
 * Reads the state of `tableToSearch` from an address, in a browser or on a server. It gives every part
 * that an address can hold, at its default where this one has none or a broken one, so all of it can go
 * into `useDataTable` as `state`. An address is anybody's to write: a column that isn't there, an
 * operator that doesn't suit it, a page of -4 and a size that isn't offered are dropped, each by itself.
 */
export function tableFromSearch<Row>(
  search: TableSearch,
  options: TableAddressOptions<Row>,
): TableAddressState {
  const { leaves, start, fields, sortable, hideable, pageSizes, prefix } = rulesOf(options);
  const ids = leaves.map(({ id }) => id);
  const pairs = pairsOf(search);
  const textOf = (name: keyof typeof names) =>
    pairs.find(([each]) => each === prefix + names[name])?.[1];

  /** The columns of a list, each once. An empty list was emptied; one with nothing good in it is broken. */
  function readIds(
    name: "hidden" | "order" | "start" | "end",
    usual: readonly string[],
    known: readonly string[] = ids,
  ): readonly string[] {
    const text = textOf(name);
    if (text === undefined) return usual;
    const read = [...new Set(listTexts(text).map(readId))].filter((id) => known.includes(id));
    return read.length > 0 || text === "" ? read : usual;
  }

  function readSort(): DataTableState["sort"] {
    const text = textOf("sort");
    if (text === undefined) return start.sort;
    const sort = new Map<string, DataTableState["sort"][number]>();
    for (const part of listTexts(text)) {
      const isDown = part.startsWith("-");
      const column = readId(isDown ? part.slice(1) : part);
      if (sortable.has(column) && !sort.has(column)) {
        sort.set(column, { column, direction: isDown ? "descending" : "ascending" });
      }
    }
    return sort.size > 0 || text === "" ? [...sort.values()] : start.sort;
  }

  function readFilters(): DataTableState["filters"] {
    const filters: QueryCondition[] = [];
    const counts = new Map<string, number>();
    for (const [name, text] of pairs) {
      const positive = fields.get(name);
      const plain = name.startsWith(`${prefix}-`) && prefix + name.slice(prefix.length + 1);
      const field = positive ?? (plain ? fields.get(plain) : undefined);
      const read = field && readFilter(!positive, text, field);
      if (!read) continue;
      const count = (counts.get(field.id) ?? 0) + 1;
      counts.set(field.id, count);
      const id = count > 1 ? `${field.id}-${count}` : field.id;
      filters.push({ ...read, id, field: field.id });
    }
    return filters.length > 0 || textOf("noFilters") === "none" ? filters : start.filters;
  }

  const page = textOf("page") ?? "";
  const size = textOf("size");
  return {
    sort: readSort(),
    filters: readFilters(),
    search: textOf("search") ?? start.search,
    page: /^[1-9]\d{0,8}$/.test(page) ? Number(page) : start.page,
    pageSize: pageSizes.find((each) => String(each) === size) ?? start.pageSize,
    hidden: readIds("hidden", start.hidden, hideable),
    order: readIds("order", start.order),
    pinned: { start: readIds("start", start.pinned.start), end: readIds("end", start.pinned.end) },
  };
}
