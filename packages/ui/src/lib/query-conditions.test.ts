import { describe, expect, it } from "vitest";
import {
  conditionsToSearch,
  isConditionComplete,
  operatorsFor,
  type QueryCondition,
  type QueryField,
  type QueryNode,
  queryToText,
  searchToConditions,
  testCondition,
  testQuery,
} from "./query-conditions.js";

interface Order {
  status: string | null;
  total: number | null;
  due: string | number | Date | null;
  owner: string;
  tags: string[];
  paid: boolean | null;
  customer?: { name: string };
}

const fields: QueryField<Order>[] = [
  {
    id: "status",
    label: "Status",
    kind: "choice",
    options: [
      { value: "open", label: "Open" },
      { value: "waiting", label: "Waiting" },
      { value: "on hold", label: "On hold" },
    ],
  },
  { id: "total", label: "Total", kind: "number" },
  { id: "due", label: "Due", kind: "date" },
  { id: "owner", label: "Owner", kind: "text" },
  { id: "tags", label: "Tags", kind: "choice", multiple: true },
  { id: "paid", label: "Paid", kind: "boolean" },
  {
    id: "customer",
    label: "Customer",
    kind: "text",
    value: (order) => order.customer?.name,
  },
];

const order: Order = {
  status: "open",
  total: 100,
  due: "2026-12-24",
  owner: "Zoë Müller",
  tags: ["vip", "new"],
  paid: false,
  customer: { name: "Harbour Bakery" },
};
const blank: Order = { status: null, total: null, due: "", owner: " ", tags: [], paid: null };

const condition = (field: string, operator: string, value?: unknown): QueryCondition => ({
  id: `${field}-${operator}`,
  field,
  operator,
  ...(value === undefined ? {} : { value }),
});
const matches = (record: Order, ...rest: [string, string, unknown?]) =>
  testCondition(condition(...rest), record, fields);

describe("testCondition", () => {
  it.each<[string, string, unknown, boolean, boolean]>([
    // field, operator, value, the order, a record with nothing in it
    ["owner", "is", "zoe muller", true, false],
    ["owner", "is", "zoe", false, false],
    ["owner", "is", ["ada", "ZOË MÜLLER"], true, false],
    ["owner", "is-not", "zoe muller", false, true],
    ["owner", "contains", "MULL", true, false],
    ["owner", "not-contains", "mull", false, true],
    ["owner", "starts", "zoe", true, false],
    ["owner", "ends", "ller", true, false],
    ["owner", "empty", undefined, false, true],
    ["owner", "not-empty", undefined, true, false],
    ["total", "is", "100", true, false],
    ["total", "is-not", 100, false, true],
    ["total", "more", 99.5, true, false],
    ["total", "more", 100, false, false],
    ["total", "at-least", 100, true, false],
    ["total", "less", 0.5, false, false],
    ["total", "at-most", 100, true, false],
    ["total", "between", [100, 200], true, false],
    ["total", "between", [200, 100], true, false],
    ["total", "empty", undefined, false, true],
    ["due", "is", "2026-12-24", true, false],
    ["due", "is-not", "2026-12-24", false, true],
    ["due", "before", "2026-12-24", false, false],
    ["due", "until", "2026-12-24", true, false],
    ["due", "after", "2026-12-23", true, false],
    ["due", "from", "2026-12-25", false, false],
    ["due", "between", ["2026-12-01", "2026-12-31"], true, false],
    ["due", "not-empty", undefined, true, false],
    ["status", "is", "open", true, false],
    ["status", "is", ["waiting", "open"], true, false],
    ["status", "is-not", ["waiting", "open"], false, true],
    ["status", "empty", undefined, false, true],
    ["tags", "include", ["old", "vip"], true, false],
    ["tags", "exclude", ["old", "vip"], false, true],
    ["tags", "include-all", ["new", "vip"], true, false],
    ["tags", "include-all", ["old", "vip"], false, false],
    ["tags", "empty", undefined, false, true],
    ["paid", "is", false, true, false],
    ["paid", "is", "true", false, false],
    ["customer", "contains", "bakery", true, false],
  ])("%s %s %j", (field, operator, value, full, nothing) => {
    expect(matches(order, field, operator, value)).toBe(full);
    expect(matches(blank, field, operator, value)).toBe(nothing);
  });

  it("goes by the day of a moment", () => {
    const at = (due: Order["due"]) => ({ ...order, due });
    expect(matches(at("2026-12-24T23:30:00Z"), "due", "is", "2026-12-24")).toBe(true);
    expect(matches(at(new Date(2026, 11, 24, 23, 30)), "due", "is", "2026-12-24")).toBe(true);
    expect(matches(at(new Date(2026, 11, 24, 23, 30).getTime()), "due", "is", "2026-12-24")).toBe(
      true,
    );
    expect(matches(at(new Date(Number.NaN)), "due", "empty")).toBe(true);
    expect(matches(at(Number.NaN), "due", "empty")).toBe(true);
    expect(matches(at("soon"), "due", "empty")).toBe(true);
  });

  it("lets everything through that isn't a whole condition", () => {
    for (const [field, operator, value] of [
      ["owner", "contains", ""],
      ["owner", "contains", undefined],
      ["total", "more", ""],
      ["total", "more", "abc"],
      ["total", "between", [5]],
      ["total", "between", [5, null]],
      ["due", "is", "2026-02-29"],
      ["due", "is", "2026-04-31"],
      ["due", "is", "2026-13-01"],
      ["status", "is", []],
      ["status", "sounds-like", "open"],
      ["status", "constructor", "open"],
      ["total", "contains", "1"],
      ["gone", "is", "x"],
      ["constructor", "is", "x"],
    ] as const) {
      expect(matches(order, field, operator, value), `${field} ${operator}`).toBe(true);
      expect(isConditionComplete(condition(field, operator, value), fields)).toBe(false);
    }
    expect(isConditionComplete(condition("total", "more", 5), fields)).toBe(true);
    expect(isConditionComplete(condition("owner", "empty"), fields)).toBe(true);
  });

  it("asks the field's own test first, and falls back on ours", () => {
    const own: QueryField<Order> = {
      id: "due",
      label: "Due",
      kind: "date",
      operators: ["is", { value: "last", label: "is in the last", needsValue: true }],
      test: (value, { operator, value: days }) =>
        operator === "last" ? value === "2026-12-24" && days === 7 : undefined,
      describe: ({ operator, value }) =>
        operator === "last" ? `is in the last ${value} days` : undefined,
    };
    const test = (operator: string, value: unknown) =>
      testCondition(condition("due", operator, value), order, [own]);
    expect(test("last", 7)).toBe(true);
    expect(test("last", 6)).toBe(false);
    expect(test("is", "2026-12-01")).toBe(false);
    // Not one of the field's operators, so no condition.
    expect(test("after", "2027-01-01")).toBe(true);
    expect(queryToText(condition("due", "last", 7), [own])).toBe("Due is in the last 7 days");
    expect(queryToText(condition("due", "is", "2026-12-01"), [own])).toBe("Due is Dec 1, 2026");
  });
});

const group = (combinator: "and" | "or", rules: QueryNode["rules"], not?: boolean): QueryNode => ({
  id: "group",
  combinator,
  rules,
  ...(not === undefined ? {} : { not }),
});
const yes = condition("status", "is", "open");
const no = condition("status", "is", "waiting");
const unfinished = condition("total", "more", "");

describe("testQuery", () => {
  const test = (query: Parameters<typeof testQuery>[0]) => testQuery(query, order, fields);

  it("joins with and, or and not, however deep", () => {
    expect(test(group("and", [yes, yes]))).toBe(true);
    expect(test(group("and", [yes, no]))).toBe(false);
    expect(test(group("or", [no, yes]))).toBe(true);
    expect(test(group("or", [no, no]))).toBe(false);
    expect(test(group("and", [yes, group("or", [no, group("and", [yes, no], true)])]))).toBe(true);
    expect(test(group("or", [yes], true))).toBe(false);
  });

  it("leaves out what isn't a condition, instead of counting it as met", () => {
    expect(test(group("or", [no, unfinished]))).toBe(false);
    expect(test(group("or", [no, group("and", [])]))).toBe(false);
    expect(test(group("or", [no, group("and", [unfinished], true)]))).toBe(false);
    expect(test(group("and", [yes, condition("gone", "is", "x")]))).toBe(true);
    expect(test(group("and", []))).toBe(true);
    expect(test(group("and", [unfinished], true))).toBe(true);
  });

  it("takes one condition, or a list that all have to be met", () => {
    expect(test(no)).toBe(false);
    expect(test([yes, no])).toBe(false);
    expect(test([])).toBe(true);
  });
});

describe("operatorsFor", () => {
  it("gives those of the kind, with their words", () => {
    const [, total, , , tags, paid] = fields as [QueryField, ...QueryField[]];
    expect(operatorsFor(total as QueryField).map(({ value }) => value)).toEqual([
      "is",
      "is-not",
      "more",
      "at-least",
      "less",
      "at-most",
      "between",
      "empty",
      "not-empty",
    ]);
    expect(operatorsFor(tags as QueryField)[0]).toEqual({
      value: "include",
      label: "include",
      needsValue: true,
    });
    expect(operatorsFor(paid as QueryField)).toHaveLength(1);
    expect(operatorsFor({ ...(total as QueryField), operators: ["empty", "odd"] })).toEqual([
      { value: "empty", label: "is empty", needsValue: false },
      { value: "odd", label: "odd", needsValue: true },
    ]);
    expect(operatorsFor(paid as QueryField, { operators: { is: "ist" } })[0]?.label).toBe("ist");
  });
});

describe("queryToText", () => {
  it("writes a sentence", () => {
    expect(
      queryToText(
        [
          condition("status", "is", ["open", "waiting"]),
          condition("total", "between", [1000, 2500.5]),
          condition("due", "before", "2026-12-24"),
          condition("paid", "is", false),
        ],
        fields,
      ),
    ).toBe(
      "Status is Open or Waiting, Total is between 1,000 and 2,500.5, Due is before Dec 24, 2026, and Paid is no",
    );
    expect(
      queryToText(
        group("and", [
          condition("owner", "empty"),
          group("or", [yes, condition("tags", "include-all", ["vip", "new"])]),
          group("or", [no], true),
          group("and", []),
        ]),
        fields,
      ),
    ).toBe(
      "Owner is empty, (Status is Open or Tags include all of vip and new), and not (Status is Waiting)",
    );
    expect(queryToText([], fields)).toBe("");
  });

  it("names what isn't a whole condition, too", () => {
    expect(queryToText(unfinished, fields)).toBe("Total is more than (not set)");
    expect(queryToText(condition("total", "between", [5]), fields)).toBe(
      "Total is between 5 and (not set)",
    );
    expect(queryToText(condition("region", "is", "north"), fields)).toBe("region is north");
    expect(queryToText(condition("status", "sounds-like", "gone"), fields)).toBe(
      "Status sounds-like gone",
    );
    expect(
      queryToText(condition("status", "constructor", "gone"), fields, { words: { operators: {} } }),
    ).toBe("Status constructor gone");
    // Of a day, only a text is one: 7 may be the number of days of an operator of your own.
    expect(queryToText(condition("due", "last", 7), fields)).toBe("Due last 7");
  });

  it("speaks another language", () => {
    const words = {
      operators: { is: "ist", more: "ist mehr als", between: "liegt zwischen" },
      yes: "ja",
      not: (text: string) => `nicht (${text})`,
    };
    const german = (query: Parameters<typeof queryToText>[0]) =>
      queryToText(query, fields, { locale: "de-DE", words });
    expect(
      german([
        condition("status", "is", ["open", "waiting"]),
        condition("total", "more", 1234.5),
        condition("paid", "is", true),
      ]),
    ).toBe("Status ist Open oder Waiting, Total ist mehr als 1.234,5 und Paid ist ja");
    expect(german(group("or", [condition("due", "is", "2026-12-24")], true))).toBe(
      "nicht (Due ist 24.12.2026)",
    );
    expect(
      queryToText(yes, fields, {
        words: { sentence: ({ field, operator, value }) => `${value} ${operator} ${field}` },
      }),
    ).toBe("Open is Status");
  });
});

describe("the text of conditions", () => {
  const back = (text: string) => searchToConditions(text, fields);
  const plain = (conditions: readonly QueryCondition[]) =>
    conditions.map(({ field, operator, value }) => [field, operator, value]);

  it("is short, and what people type", () => {
    expect(
      conditionsToSearch([
        condition("status", "is", ["open"]),
        condition("total", "more", 100),
        condition("owner", "is-not", "ada"),
        condition("due", "between", ["2026-01-01", "2026-02-01"]),
        condition("status", "is", ["on hold", "open"]),
        condition("owner", "contains", "mül"),
        condition("tags", "include-all", ["vip", "new"]),
        condition("owner", "empty"),
      ]),
    ).toBe(
      'status:open total:>100 -owner:ada due:2026-01-01..2026-02-01 status:"on hold",open owner:*mül* tags:+vip+new owner:""',
    );
  });

  it("comes back as the same conditions, for every operator", () => {
    const awkward = 'a "b" \\ c:d, *e* (f)+g..h -i';
    const conditions = [
      ...["is", "is-not", "contains", "not-contains", "starts", "ends"].flatMap((operator) =>
        ["ada", awkward, "-x", ">5", "5..6", "*", '"', "\\", "ü"].map((value) =>
          condition("owner", operator, value),
        ),
      ),
      condition("owner", "is", ["a", "b,c"]),
      condition("owner", "contains", ["a", "b"]),
      ...["is", "is-not", "more", "at-least", "less", "at-most"].flatMap((operator) =>
        [0, -5, 1.5, 1e21].map((value) => condition("total", operator, value)),
      ),
      condition("total", "between", [-5, 1.5]),
      ...["is", "is-not", "before", "until", "after", "from"].map((operator) =>
        condition("due", operator, "2026-12-24"),
      ),
      condition("status", "is-not", ["on hold", "open"]),
      condition("tags", "include", ["a b"]),
      condition("tags", "exclude", ["a+b", "c"]),
      condition("tags", "include-all", ["+", "a"]),
      condition("paid", "is", true),
      condition("paid", "is", false),
      ...fields
        .slice(0, 5)
        .flatMap(({ id }) => [condition(id, "empty"), condition(id, "not-empty")]),
    ];
    const { conditions: read, rest } = back(conditionsToSearch(conditions));
    expect(plain(read)).toEqual(plain(conditions));
    expect(rest).toBe("");
    expect(new Set(read.map(({ id }) => id)).size).toBe(read.length);
  });

  it("holds operators and field names of your own", () => {
    const own: QueryField[] = [
      {
        id: "due date",
        label: "Due",
        kind: "date",
        operators: ["last", { value: "is today", label: "is today", needsValue: false }],
      },
    ];
    const conditions = [
      condition("due date", "last", { amount: 7, unit: "day" }),
      condition("due date", "last", 7),
      condition("due date", "last", "7"),
      condition("due date", "last", "a week"),
      condition("due date", "is today"),
    ];
    const read = searchToConditions(conditionsToSearch(conditions), own);
    expect(plain(read.conditions)).toEqual(plain(conditions));
  });

  it("leaves out what isn't finished", () => {
    expect(conditionsToSearch([unfinished, condition("total", "between", [1, null]), yes])).toBe(
      "status:open",
    );
  });

  it("gives back the words that are no condition", () => {
    const read = back(
      'blue  status:open "status:open" https://example.com color:red total:abc total: status:gone -total:>5 paid:*x*',
    );
    expect(plain(read.conditions)).toEqual([["status", "is", ["open"]]]);
    expect(read.rest).toBe(
      'blue "status:open" https://example.com color:red total:abc total: status:gone -total:>5 paid:*x*',
    );
    expect(back("")).toEqual({ conditions: [], rest: "" });
  });

  it("reads what a person writes: labels, capitals, a quote that isn't closed", () => {
    const read = back('STATUS:Waiting Customer:"harbour bak"* owner:"ada lo');
    expect(plain(read.conditions)).toEqual([
      ["status", "is", ["waiting"]],
      ["customer", "starts", "harbour bak"],
      ["owner", "is", "ada lo"],
    ]);
    expect(plain(back('owner:"ada\\').conditions)).toEqual([["owner", "is", "ada"]]);
    expect(back('blue:"ada\\').rest).toBe('blue:"ada\\');
  });
});
