/** Files and cells of tables, columns that find their fields, filters as text, addresses, searching. */
import * as fc from "fast-check";
import { expect } from "vitest";
import { addressField, readAddress, writeAddress } from "../../src/hooks/use-address-state.js";
import {
  checkRows,
  convertValue,
  type ImportField,
  matchColumns,
} from "../../src/lib/column-match.js";
import { dashboardStateToQuery, parseDashboardState } from "../../src/lib/dashboard-state.js";
import { describeDashboardState } from "../../src/lib/dashboard-words.js";
import { isPlainDate } from "../../src/lib/date-utils.js";
import { findText } from "../../src/lib/find-text.js";
import { matchScore } from "../../src/lib/match-score.js";
import {
  conditionsToSearch,
  type QueryCondition,
  type QueryField,
  searchToConditions,
} from "../../src/lib/query-conditions.js";
import { tableFromSearch, tableToSearch } from "../../src/lib/table-address.js";
import { parseCsv, parseTsv, toCsv, toTsv } from "../../src/lib/table-file.js";
import {
  compareValues,
  type DataTableState,
  type DataValue,
  defaultTableState,
  sortRows,
} from "../../src/lib/table-model.js";
import { holds, reads, textOf, wholeText } from "./fuzz.js";

const signs = [..."\",;\t|\r\n'=+-@ a1.", '""', "\r\n", "sep=;", "\ufeff", "＝", "-5", "1,5"];
reads("parseCsv", signs, (text) => {
  for (const row of parseCsv(text)) expect(row.length).toBeGreaterThan(0);
});
reads("parseTsv", signs, parseTsv);

/** Rows that are all as long as the first. */
const cells = fc.integer({ min: 1, max: 4 }).chain((width) =>
  fc.array(fc.array(textOf(signs, 6), { minLength: width, maxLength: width }), {
    minLength: 1,
    maxLength: 5,
  }),
);
const columnsOf = (rows: readonly (readonly string[])[]) =>
  (rows[0] ?? []).map((_, i) => ({ value: (row: readonly string[]) => row[i] }));
const plain = { header: false, formulas: "keep" } as const;
holds(
  "parseCsv reads whatever toCsv writes",
  [cells, fc.constantFrom(",", ";", "\t", "|"), fc.boolean()],
  (rows, separator, bom) => {
    const file = toCsv(rows, columnsOf(rows), { ...plain, separator, bom });
    expect(parseCsv(file, { separator })).toEqual(rows);
  },
);
holds("parseTsv reads whatever toTsv writes", [cells], (rows) => {
  expect(parseTsv(toTsv(rows, columnsOf(rows), plain))).toEqual(rows);
});
holds(
  "toCsv and toTsv leave no formula in a cell",
  [cells, textOf(signs, 6), fc.constantFrom(",", ";", "\t", "|")],
  (rows, label, separator) => {
    const columns = columnsOf(rows).map((column) => ({ ...column, label }));
    const read = [
      ...parseCsv(toCsv(rows, columns, { separator }), { separator }),
      ...parseTsv(toTsv(rows, columns)),
    ];
    for (const cell of read.flat())
      if (/^[=+\-@\t\r\n＝＋－＠][\s\S]/.test(cell)) expect(cell).toMatch(/^[+-]?\d+([.,]\d+)*%?$/);
  },
);

const today = "2026-12-26";
const imported: ImportField[] = [
  { id: "name", label: "Full name", kind: "text" },
  { id: "mail", label: "E-mail address", aliases: ["Mail"], kind: "email" },
  { id: "born", label: "Date of birth", kind: "date" },
  { id: "count", label: "Count", kind: "number" },
  { id: "fee", label: "Fee", kind: "money" },
  { id: "paid", label: "Paid", kind: "yes-no" },
  {
    id: "boat",
    label: "Boat",
    kind: "choice",
    options: [
      { value: "1x", label: "Single" },
      { value: "2x", label: "Double" },
    ],
  },
];
const written = [
  ..."0123456789.,/- :'’a@€%",
  ...["24.12.2026", "12/24/26", "1 Dec 2026", "Mai", "T10:30", "am", "Z", "+01:00", "1,234"],
  ...["a@b.cd", "yes", "Single", "\u00a0", "٣", "e", "mail", "Full", "name", "date of"],
];
reads("convertValue", written, (text) => {
  for (const field of imported) {
    const { value = null, reason } = convertValue(text, field, { today });
    // An empty cell is no problem here. Any other is a value or a problem, never nothing.
    expect(value === null).toBe(reason !== undefined || text.trim() === "");
    if (value === null) continue;
    if (field.kind === "date") expect(isPlainDate(String(value))).toBe(true);
    if (field.kind === "number" || field.kind === "money")
      expect(Number.isFinite(value)).toBe(true);
  }
});
reads("matchColumns", written, (text) => {
  const found = matchColumns([text, "Name", text], [[text, "a", ""]], imported);
  expect(found.map(({ fieldId }) => fieldId)).toEqual(imported.map(({ id }) => id));
  const used = found.flatMap(({ column }) => column ?? []);
  expect(new Set(used).size).toBe(used.length);
});
/** A heading with a cell below it. Some have the name of a field, or one that holds it. */
const column = fc.tuple(
  fc.oneof(
    textOf(written, 4),
    fc.constantFrom("FULL NAME", "e_mail address", "Birth: date of birth", "Count", "Fee", "boats"),
  ),
  textOf(written, 4),
);
holds(
  "matchColumns finds the same columns, whatever order they stand in",
  [
    fc
      .array(column, { minLength: 1, maxLength: 8 })
      .chain((all) =>
        fc.tuple(fc.constant(all), fc.shuffledSubarray(all, { minLength: all.length })),
      ),
  ],
  ([columns, others]) => {
    const found = (all: typeof columns) => {
      const [headings, cells] = [0, 1].map((row) => all.map((each) => each[row as 0]));
      const matches = matchColumns(headings ?? [], [cells ?? []], imported);
      return matches.map(({ column }) => (column === null ? null : all[column]));
    };
    expect(found(others)).toEqual(found(columns));
  },
);
holds(
  "matchColumns gives each field the column with its name",
  [fc.shuffledSubarray(imported, { minLength: 1 }), textOf(written, 4)],
  (named, cell) => {
    const headings = named.map(({ label }) => ` ${label.toUpperCase().replace(/ /g, "_")}:`);
    const matches = matchColumns(headings, [named.map(() => cell)], imported);
    for (const [i, { id }] of named.entries())
      expect(matches.find(({ fieldId }) => fieldId === id)).toMatchObject({
        column: i,
        sure: "exact",
      });
  },
);
holds(
  "checkRows loses no cell: each is a value or a problem",
  [fc.array(fc.array(textOf(written, 5), { maxLength: 8 }), { maxLength: 6 })],
  (rows) => {
    const matches = imported.map(({ id }, column) => ({ fieldId: id, column }));
    const { records, problems } = checkRows(rows, matches, imported, { today });
    const filled = rows.flatMap((row, i) => (row.some((text) => text.trim()) ? [i + 2] : []));
    expect(records.map(({ row }) => row)).toEqual(filled);
    for (const { row, values } of records) {
      for (const [column, { id }] of imported.entries()) {
        const isWrong = problems.some((each) => each.row === row && each.fieldId === id);
        expect(values[id] === null).toBe(isWrong || !rows[row - 2]?.[column]?.trim());
      }
    }
  },
);
holds(
  "convertValue reads a number as a language writes it, and never guesses which sign is the decimal one",
  [
    fc.integer({ min: 1 - 1e15, max: 1e15 - 1 }),
    fc.nat(6),
    fc.constantFrom("en", "de", "fr", "pl", "sv", "de-CH", "en-IN", "pt-BR", "ja"),
  ],
  (digits, places, locale) => {
    const language = new Intl.NumberFormat(locale, { maximumFractionDigits: 6 });
    const parts = language.formatToParts(digits / 10 ** places);
    const text = parts.map(({ value }) => value).join("");
    const value = Number(
      parts
        .filter(({ type }) => type !== "group")
        .map((part) => ({ decimal: ".", minusSign: "-" })[part.type as string] ?? part.value)
        .join(""),
    );
    const sign = language.formatToParts(0.5).find(({ type }) => type === "decimal")?.value;
    const field = { id: "count", label: "Count", kind: "number" } as const;
    const read = convertValue(text, field, { locale, decimal: sign === "," ? "," : "." });
    expect(read.value).toBeCloseTo(value, 7);
    const guess = convertValue(text, field, { locale });
    if (guess.reason !== "ambiguous") expect(guess.value).toBeCloseTo(value, 7);
  },
);
holds(
  "convertValue reads a day in the order it is told, and never guesses which order it is",
  [
    fc.integer({ min: Date.UTC(1950, 0), max: Date.UTC(2045, 0) }),
    fc.constantFrom("dmy" as const, "mdy" as const, "ymd" as const),
    fc.constantFrom(".", "/", "-", " ", " . "),
    fc.boolean(),
    fc.boolean(),
    fc.constantFrom("", " 10:30", "T23:59:59Z", ", 1:05 pm", " 00:00:00.000 +01:00"),
  ],
  (time, dayOrder, sign, isShort, withZeros, clock) => {
    const day = new Date(time).toISOString().slice(0, 10);
    const [y = "", m = "", d = ""] = day.split("-");
    // It takes "26-12-01", and nothing for "26-12-1": that a year stands in front is too rare then.
    const zeros = withZeros || (isShort && dayOrder === "ymd");
    const bare = (part: string) => (zeros ? part : part.replace(/^0/, ""));
    const parts = { y: isShort ? y.slice(2) : y, m: bare(m), d: bare(d) };
    const text = `${[...dayOrder].map((part) => parts[part as "y"]).join(sign)}${clock}`;
    const field = { id: "born", label: "Born", kind: "date" } as const;
    expect(convertValue(text, field, { today, dayOrder })).toEqual({ value: day });
    const guess = convertValue(text, field, { today });
    if (guess.reason !== "ambiguous") expect(guess).toEqual({ value: day });
  },
);

const options = ["a", "b c", 'd"e', "f,g", "+h", "(i)", "j..k", "*", "<l", "м", "\\"].map(
  (value) => ({ value, label: `The ${value}` }),
);
const fields: QueryField[] = [
  { id: "name", label: "Name", kind: "text" },
  { id: "total", label: "Total", kind: "number" },
  { id: "due", label: "Due on", kind: "date" },
  { id: "tags", label: "Tags", kind: "choice", multiple: true, options },
  { id: "status", label: "Status", kind: "choice", options },
  { id: "paid: yes", label: 'Paid "in full"', kind: "boolean" },
];
const search = [
  ...':-+*,."\\()<>= a1',
  ...["name:", "total:", "due:", "tags:", "due on:", '"paid: yes":', "..", "2026-01-31", ">="],
  ...['""', "(last)", "\n", "-name:", "true", "*a*", '"b c"'],
];
reads("searchToConditions", search, (text) => {
  const { conditions } = searchToConditions(text, fields);
  // What it takes for a filter is one that it can write, and reads the same way again.
  const again = searchToConditions(conditionsToSearch(conditions), fields);
  expect(again).toEqual({ conditions, rest: "" });
});

// Without the one sign that nobody types: it stands for the quotes while a text is read. And without
// half an emoji, which no address can hold.
const word = textOf([...search, "Ünï", "'"], 8).filter(
  (text) => text.trim() !== "" && !/\ue000|\p{Cs}/u.test(text),
);
const number = fc.oneof(
  fc.integer(),
  fc.double({ noNaN: true, noDefaultInfinity: true }).map((value) => value || 0),
);
const day = fc
  .integer({ min: 0, max: 40_000 })
  .map((days) => new Date(days * 86_400_000).toISOString().slice(0, 10));
const choice = fc.constantFrom(...options.map(({ value }) => value));
const choices = fc.uniqueArray(choice, { minLength: 1, maxLength: 4 });
const about = (field: string, operators: readonly string[], value: fc.Arbitrary<unknown>) =>
  fc.record({ field: fc.constant(field), operator: fc.constantFrom(...operators), value });
const condition = fc.oneof(
  about("name", ["is", "is-not", "contains", "not-contains", "starts", "ends"], word),
  about("total", ["is", "is-not", "more", "at-least", "less", "at-most"], number),
  about("total", ["between"], fc.tuple(number, number)),
  about("due", ["is", "before", "until", "after", "from"], day),
  about("due", ["between"], fc.tuple(day, day)),
  about("tags", ["include", "exclude", "include-all"], choices),
  about("status", ["is", "is-not"], choices),
  about("paid: yes", ["is"], fc.boolean()),
  fc.record({
    field: fc.constantFrom("name", "total", "due", "tags", "status"),
    operator: fc.constantFrom("empty", "not-empty"),
  }),
);
/** With the ids that they get when they are read. */
const conditions = fc
  .array(condition, { maxLength: 4 })
  .map((all) => all.map((each, i): QueryCondition => ({ id: `${each.field}-${i + 1}`, ...each })));
holds("searchToConditions reads whatever conditionsToSearch writes", [conditions], (conditions) => {
  expect(searchToConditions(conditionsToSearch(conditions), fields)).toEqual({
    conditions,
    rest: "",
  });
});

// Names that are also those of the address, or have the signs in them that it uses.
const ids = ["name", "page", "-total", "a,b", "_sort", "q", "x&y=z", "back\\slash"];
const columns = ids.map((id, i) => ({
  id,
  header: id,
  sortable: true,
  filter: { ...fields[i % fields.length], id },
}));
const subset = fc.uniqueArray(fc.constantFrom(...ids));
const filterOf = (all: readonly QueryCondition[]) => {
  const counts = new Map<string, number>();
  return all.map((each): QueryCondition => {
    const field = ids[fields.findIndex(({ id }) => id === each.field)] ?? "";
    const count = (counts.get(field) ?? 0) + 1;
    counts.set(field, count);
    return { ...each, field, id: count > 1 ? `${field}-${count}` : field };
  });
};
const inAddress = fc.record({
  sort: subset.chain((all) =>
    fc.tuple(
      ...all.map((column) =>
        fc.record({
          column: fc.constant(column),
          direction: fc.constantFrom("ascending" as const, "descending" as const),
        }),
      ),
    ),
  ),
  filters: conditions.map(filterOf),
  search: wholeText(12),
  page: fc.integer({ min: 1, max: 999_999_999 }),
  pageSize: fc.constantFrom<DataTableState["pageSize"]>(10, 50, "all"),
  hidden: subset.map((all) => ids.filter((id) => all.includes(id))),
  order: subset,
  pinned: fc.record({ start: subset, end: subset }),
});
holds(
  "tableFromSearch reads whatever tableToSearch writes",
  [inAddress, fc.constantFrom("", "orders-", "-"), textOf(["other=1", "&", "=", "a", "%"], 5)],
  (state, prefix, search) => {
    const options = { columns, prefix, pageSizes: [10, 50, "all"] as const };
    const address = tableToSearch(state, { ...options, search });
    expect(tableFromSearch(address, options)).toEqual(state);
    // What it says of other things is still there.
    const other = (text: string) => new URLSearchParams(text).getAll("other");
    expect(other(address)).toEqual(other(search));
  },
);
const address = [
  ..."&=-,\\%+ a1",
  ...["sort=", "page=", "size=", "hidden=", "order=", "pin-start=", "filters=none", "q=", "name="],
  ...["_page=", "%2C", "%", "10", "-4", "1e9", "all", "name", "a\\,b", ">5", '"', "__proto__="],
];
reads("tableFromSearch", address, (text) => {
  const state = tableFromSearch(text, { columns, pageSizes: [10, 50] });
  expect(state.page).toBeGreaterThanOrEqual(1);
  expect(Number.isSafeInteger(state.page)).toBe(true);
  expect([10, 50, defaultTableState.pageSize]).toContain(state.pageSize);
  for (const list of [state.hidden, state.order, state.pinned.start, state.pinned.end])
    for (const id of list) expect(ids).toContain(id);
  for (const { column } of state.sort) expect(ids).toContain(column);
});

const period = fc.record({
  period: fc.oneof(
    fc.record({ preset: fc.constantFrom("today", "last-7-days", "year-to-date") }),
    fc.tuple(day, day).map((days) => ({ start: days.sort()[0] ?? null, end: days[1] ?? null })),
    day.map((start) => ({ start, end: null })),
  ),
  compare: fc.constantFrom({}, { compare: "same-weekdays" as const }),
  bucket: fc.constantFrom({}, { bucket: "week" as const }),
});
const marks = fc.dictionary(wholeText(6).filter(Boolean), wholeText(6), { maxKeys: 3 });
const usual = [{ id: "u", field: "status", operator: "is", value: ["a"] }];
holds(
  "parseDashboardState reads whatever dashboardStateToQuery writes",
  [
    fc.record({ period, filters: conditions, selection: marks }),
    fc.constantFrom("", "sales-", "-"),
    textOf(["other=1", "&", "=", "a", "%"], 5),
    fc.constantFrom({}, { filters: usual, selection: { a: "b" } }),
  ],
  ({ period, filters, selection }, prefix, search, defaults) => {
    const given = { fields, prefix, defaults };
    const state = {
      period: { ...period.period, ...period.compare, ...period.bucket },
      // The newest for each field, in the order of the fields, and the options in theirs.
      filters: fields.flatMap(({ id }) => {
        const last = filters.filter(({ field }) => field === id).at(-1);
        if (!last) return [];
        const { value } = last;
        const isChoice = id === "tags" || id === "status";
        const inOrder = options.flatMap((each) =>
          isChoice && Array.isArray(value) && value.includes(each.value) ? each.value : [],
        );
        return [{ ...last, id, ...(inOrder.length > 0 && { value: inOrder }) }];
      }),
      selection,
    };
    const address = dashboardStateToQuery(state, { ...given, search });
    expect(parseDashboardState(address, given)).toEqual({ ...state, dropped: [] });
    const other = (text: string) => new URLSearchParams(text).getAll("other");
    expect(other(address)).toEqual(other(search));
  },
);
const link = [
  ...'&=-,:.%+"\\ a1',
  ...["period=", "compare=", "bucket=", "mark=", "status=", "-tags=", "name=", "total=", "due="],
  ...["today", "2026-01-31", "..", "week", "%2C", "%25", "a:b", "(last)", ">", "*", "__proto__:"],
];
reads("parseDashboardState", link, (text) => {
  const state = parseDashboardState(text, { fields });
  for (const { field } of state.filters) expect(fields.map(({ id }) => id)).toContain(field);
  for (const lost of state.dropped) expect([...lost.text].length).toBeLessThanOrEqual(61);
  describeDashboardState(state, { fields });
  // What it takes is what it writes, and reads the same way again.
  const query = dashboardStateToQuery(state, { fields });
  const again = parseDashboardState(query, { fields });
  expect(again).toEqual({ ...state, dropped: [] });
});

const known = {
  q: addressField.text(),
  page: addressField.integer(1),
  status: addressField.choice(["open", "late"], null),
  tags: addressField.list([]),
  due: addressField.day(),
  archived: addressField.flag(),
};
holds(
  "readAddress reads whatever writeAddress writes",
  [
    fc.record({
      q: wholeText(8),
      page: fc.integer({ min: 1 }),
      status: fc.constantFrom("open" as const, "late" as const, null),
      tags: fc.uniqueArray(wholeText(8).filter(Boolean), { maxLength: 3 }),
      due: fc.option(day),
      archived: fc.boolean(),
    }),
    fc.constantFrom("", "team-", "a&b="),
    textOf(["other=1", "&", "=", "a", "%", "page=7", "?"], 5),
  ],
  (state, prefix, search) => {
    const written = writeAddress(known, state, search, { prefix });
    expect(readAddress(known, written, { prefix })).toEqual(state);
    const other = (text: string) => new URLSearchParams(text).getAll("other");
    expect(other(written)).toEqual(other(search));
  },
);

const words = [
  ..."aàeéAÀß -_.'İı1",
  "\u0301",
  "ﬁ",
  "가",
  "\u1100",
  "👩‍👩‍👧",
  "🇩🇪",
  "\u200d",
  "\n",
  "ab",
];
reads("findText", words, (text) => {
  // The sign in the middle of a long text is the one that goes on and on.
  const query = ["ab", text.slice(0, 5), text.charAt(text.length >> 1)];
  for (const wholeWords of [false, true]) {
    let last = 0;
    for (const { start, end } of findText(text, query, { wholeWords })) {
      expect(start).toBeGreaterThanOrEqual(last);
      expect(end).toBeGreaterThan(start);
      last = end;
    }
    expect(last).toBeLessThanOrEqual(text.length);
  }
});
holds(
  "findText finds what stands there, and cuts no sign in two",
  [textOf(words), fc.nat(20), fc.integer({ min: 1, max: 6 }), fc.boolean(), fc.boolean()],
  (text, from, length, matchCase, matchAccents) => {
    const segments = [...new Intl.Segmenter().segment(text)].map(({ segment }) => segment);
    const query = segments.slice(from, from + length).join("");
    // It has something to find in it, and neither begins nor ends with a space, which is cut off.
    fc.pre(/^[\p{L}\p{N}][\s\S]*$/u.test(query) && query.trim() === query);
    const found = findText(text, [query], { matchCase, matchAccents });
    expect(found.length).toBeGreaterThan(0);
    const edges = new Set([text.length]);
    let at = 0;
    for (const segment of segments) {
      edges.add(at);
      at += segment.length;
    }
    for (const { start, end } of found) expect(edges.has(start) && edges.has(end)).toBe(true);
  },
);
holds(
  "findText finds in plain letters what indexOf finds",
  [textOf([..."aab bcA"], 30).filter((text) => /^[ -~]*$/.test(text)), textOf([..."aabc"], 3)],
  (text, query) => {
    fc.pre(/^[a-z]+$/.test(query));
    const wanted: [number, number][] = [];
    const lower = text.toLowerCase();
    for (let at = lower.indexOf(query); at >= 0; at = lower.indexOf(query, at + query.length))
      wanted.push([at, at + query.length]);
    expect(findText(text, query).map(({ start, end }) => [start, end])).toEqual(wanted);
  },
);
holds(
  "findText finds in plain letters the whole words that a pattern finds",
  [
    fc.string({ unit: fc.constantFrom(..."aab bcA -"), maxLength: 30 }),
    fc.string({ unit: fc.constantFrom(..."abc"), minLength: 1, maxLength: 2 }),
  ],
  (text, query) => {
    const pattern = new RegExp(`\\b${query}\\b`, "gi");
    const wanted = Array.from(text.matchAll(pattern), ({ index }) => [index, index + query.length]);
    const found = findText(text, query, { wholeWords: true });
    expect(found.map(({ start, end }) => [start, end])).toEqual(wanted);
  },
);
reads("matchScore", words, (text) => {
  for (const match of [matchScore(text, "ab e"), matchScore("ab e", text)]) {
    let last = -1;
    for (const [start, end] of match?.ranges ?? []) {
      expect(start).toBeGreaterThan(last);
      expect(end).toBeGreaterThan(start);
      last = end;
    }
    expect(last).toBeLessThanOrEqual(Math.max(text.length, 4));
  }
});
holds(
  "matchScore has nothing better than the text itself",
  // Spaces around it, and more than one in a row, are left out of what somebody typed. So are accents
  // without a letter.
  [
    textOf(words, 10).map((text) =>
      text
        .replace(/(^|\s)[\u0300-\u036f\u064b-\u065f\u0670]+/g, "$1")
        .trim()
        .replace(/\s+/g, " "),
    ),
    textOf(words, 10),
  ],
  (text, other) => {
    const own = matchScore(text, text);
    expect(own).not.toBeNull();
    expect(matchScore(other, text)?.score ?? 0).toBeLessThanOrEqual(own?.score ?? 0);
  },
);

const value: fc.Arbitrary<DataValue> = fc.oneof(
  textOf(["a", "B", "é", "e", "10", "9", " ", "-", "ß", "ss", "2026-01-31"], 4),
  fc.integer({ min: -3, max: 3 }),
  fc.double(),
  fc.boolean(),
  fc.date({ min: new Date(0), max: new Date(5) }),
  fc.constantFrom(null, undefined, "", " ", -0),
);
holds("compareValues puts any three values in one order", [value, value, value], (a, b, c) => {
  const order = (one: DataValue, other: DataValue) => Math.sign(compareValues(one, other));
  expect(order(a, a)).toBe(0);
  expect(order(a, b) + order(b, a)).toBe(0);
  if (order(a, b) <= 0 && order(b, c) <= 0) expect(order(a, c)).toBeLessThanOrEqual(0);
});
holds(
  "sortRows keeps every row, sorts by one column after the other, and leaves equal rows in their order",
  [
    fc.array(fc.record({ one: value, two: value }), { maxLength: 12 }),
    fc.array(
      fc.record({
        column: fc.constantFrom("one" as const, "two" as const),
        direction: fc.constantFrom("ascending" as const, "descending" as const),
      }),
      { maxLength: 2 },
    ),
  ],
  (rows, sort) => {
    const sorted = sortRows(
      rows,
      [
        { id: "one", header: "One" },
        { id: "two", header: "Two" },
      ],
      sort,
    );
    expect(new Set(sorted)).toEqual(new Set(rows));
    expect(sorted).toHaveLength(rows.length);
    const isEmpty = (each: DataValue) => compareValues(each, undefined) === 0;
    for (const [i, row] of sorted.entries()) {
      const before = sorted[i - 1];
      if (!before) continue;
      const orders = sort.map(({ column, direction }) => {
        const [one, other] = [before[column], row[column]];
        // What is empty stands at the end in both directions.
        const isTurned = direction === "descending" && !isEmpty(one) && !isEmpty(other);
        return Math.sign(compareValues(one, other)) * (isTurned ? -1 : 1);
      });
      const first = orders.find((order) => order !== 0) ?? 0;
      expect(first).toBeLessThanOrEqual(0);
      if (first === 0) expect(rows.indexOf(before)).toBeLessThan(rows.indexOf(row));
    }
  },
);
