import { describe, expect, it } from "vitest";
import { seeded } from "./seeded-random.js";
import { type TableAddressOptions, tableFromSearch, tableToSearch } from "./table-address.js";
import { type DataColumn, type DataTableState, defaultTableState } from "./table-model.js";

interface Invoice {
  id: string;
}

const columns: DataColumn<Invoice>[] = [
  { id: "number", header: "Invoice", sortable: true, hideable: false, filter: "text" },
  {
    id: "status",
    header: "Status",
    sortable: true,
    filter: {
      kind: "choice",
      options: [
        { value: "paid", label: "Paid" },
        { value: "late", label: "Late" },
        { value: "on hold", label: "On hold" },
      ],
    },
  },
  { id: "amount", header: "Amount", sortable: true, filter: "number" },
  { id: "due", header: "Due", sortable: true, filter: "date" },
  {
    id: "about",
    header: "About",
    columns: [
      { id: "tags", header: "Tags", filter: { kind: "choice", multiple: true } },
      { id: "sent", header: "Sent", filter: "boolean" },
      // Names that the address has a use of its own for.
      { id: "page", header: "Page", sortable: true, filter: "number" },
      { id: "-odd, one", header: "Odd", sortable: true, filter: "text" },
    ],
  },
  { id: "notes", header: "Notes" },
];
const options: TableAddressOptions<Invoice> = { columns, pageSizes: [10, 25, "all"] };

const there = (state: Partial<DataTableState>, more = {}) =>
  tableToSearch(state, { ...options, ...more });
const back = (search: Parameters<typeof tableFromSearch>[0], more = {}) =>
  tableFromSearch(search, { ...options, ...more });
const filter = (field: string, operator: string, value?: unknown) => ({
  id: field,
  field,
  operator,
  ...(value !== undefined && { value }),
});

describe("tableToSearch", () => {
  it("writes a short text that people can read", () => {
    const state: Partial<DataTableState> = {
      filters: [filter("status", "is", ["paid", "late"])],
      sort: [{ column: "amount", direction: "descending" }],
      page: 3,
    };
    expect(there(state)).toBe("status=paid,late&sort=-amount&page=3");
  });

  it("writes nothing for a table at its defaults", () => {
    expect(there({})).toBe("");
    expect(there(defaultTableState)).toBe("");
    const defaults: Partial<DataTableState> = {
      sort: [{ column: "due", direction: "ascending" }],
      filters: [filter("status", "is", ["late"])],
      pageSize: 25,
      hidden: ["sent", "status"],
    };
    expect(there({ ...defaultTableState, ...defaults }, { defaults })).toBe("");
    // Which column was hidden first is no difference.
    expect(there({ hidden: ["status", "sent"] }, { defaults })).toBe("");
  });

  it("says so when somebody took a default away", () => {
    const defaults: Partial<DataTableState> = {
      sort: [{ column: "due", direction: "ascending" }],
      filters: [filter("status", "is", ["late"])],
      search: "mill",
      hidden: ["sent"],
    };
    const text = there(defaultTableState, { defaults });
    expect(text).toBe("q=&filters=none&sort=&hidden=");
    expect(back(text, { defaults })).toMatchObject({
      sort: [],
      filters: [],
      search: "",
      hidden: [],
    });
  });

  it("leaves out what isn't worth sharing", () => {
    const state: Partial<DataTableState> = {
      selected: ["1"],
      allMatching: true,
      expanded: ["1"],
      pinnedRows: { top: ["1"], bottom: [] },
      widths: { amount: 200 },
    };
    expect(there(state)).toBe("");
  });

  it("leaves out half a filter, and one on a column that is gone", () => {
    expect(there({ filters: [filter("amount", "more"), filter("colour", "is", "red")] })).toBe("");
  });

  it("writes only what is read again", () => {
    const sort = [{ column: "notes", direction: "ascending" }] as const;
    expect(there({ sort, hidden: ["number", "colour"] })).toBe("");
    // The app itself may begin with a column that people can't sort by.
    expect(back("sort=-notes", { defaults: { sort } }).sort).toEqual([
      { column: "notes", direction: "descending" },
    ]);
  });

  it("keeps what else stands in the address", () => {
    const search = "?tab=open&status=late&page=4&tag=a&tag=b";
    expect(there({ page: 2 }, { search })).toBe("tab=open&tag=a&tag=b&page=2");
  });

  it("takes the two Dates of a range as the days they are here", () => {
    const days = [new Date(2026, 11, 1, 0, 30), new Date(2026, 11, 24, 23, 30)];
    const { filters } = back(there({ filters: [filter("due", "between", days)] }));
    expect(filters).toMatchObject([{ operator: "between", value: ["2026-12-01", "2026-12-24"] }]);
  });

  it("takes a Date in a filter as the day it is here", () => {
    const text = there({ filters: [filter("due", "is", new Date(2026, 11, 24, 23, 30))] });
    expect(text).toBe("due=2026-12-24");
  });
});

describe("tableFromSearch", () => {
  it("gives every part, at its default when the address has none", () => {
    expect(back("")).toEqual({
      sort: [],
      filters: [],
      search: "",
      page: 1,
      pageSize: 10,
      hidden: [],
      order: [],
      pinned: { start: [], end: [] },
    });
  });

  it("reads a text, a URLSearchParams and what Next.js gives a page alike", () => {
    const expected = { page: 2, search: "a b", filters: [filter("sent", "is", true)] };
    expect(back("?q=a+b&sent=true&page=2")).toMatchObject(expected);
    expect(back(new URLSearchParams("q=a+b&sent=true&page=2"))).toMatchObject(expected);
    const record = { q: "a b", sent: ["true"], page: "2", other: undefined };
    expect(back(record)).toMatchObject(expected);
  });

  it("drops what makes no sense, and that alone", () => {
    const { sort, filters, page, hidden, order } = back(
      "status=gone,paid&status=(contains)x&amount=lots&amount=%3E5&due=2026-02-31&colour=red" +
        "&notes=x&sort=-colour,-amount,notes,amount,&page=-4&hidden=number,colour,sent&order=due,colour,due",
    );
    expect(filters).toEqual([
      filter("status", "is", ["paid"]),
      { ...filter("amount", "more", 5), id: "amount" },
    ]);
    expect(sort).toEqual([{ column: "amount", direction: "descending" }]);
    expect(page).toBe(1);
    expect(hidden).toEqual(["sent"]);
    expect(order).toEqual(["due"]);
    for (const wrong of ["abc", "0", "1.5", "", "1e9", "99999999999999999999", " 2"]) {
      expect(back({ page: wrong }).page, wrong).toBe(1);
    }
  });

  it("falls back to the default when nothing of a part can be read", () => {
    const defaults: Partial<DataTableState> = {
      sort: [{ column: "due", direction: "ascending" }],
      filters: [filter("status", "is", ["late"])],
    };
    expect(back("sort=colour&status=gone", { defaults })).toMatchObject(defaults);
  });

  it("takes a page size only from those that are offered", () => {
    expect(back("size=25").pageSize).toBe(25);
    expect(back("size=all").pageSize).toBe("all");
    expect(back("size=1000000").pageSize).toBe(10);
    expect(tableFromSearch("size=25", { columns }).pageSize).toBe(10);
    expect(there({ pageSize: 1_000_000 })).toBe("");
  });

  it("gives each filter an id of its own, the same one each time", () => {
    const search = "amount=%3E5&amount=%3C9&sent=true";
    expect(back(search).filters.map(({ id }) => id)).toEqual(["amount", "amount-2", "sent"]);
  });

  it("survives any text", () => {
    const random = seeded(7);
    const signs = '"\\,-_:()*+<>.=&%?# aé1\n';
    for (let round = 0; round < 200; round += 1) {
      const junk = Array.from({ length: 12 }, () => signs[Math.floor(random() * signs.length)]);
      const names = ["status", "-status", "amount", "due", "number", "sort", "hidden", "pin-end"];
      const read = back(Object.fromEntries(names.map((name) => [name, junk.join("")])));
      // What was read is whole: it can be written and read again.
      expect(back(there(read))).toEqual(read);
    }
  });
});

describe("there and back", () => {
  it.each<[string, Partial<DataTableState>]>([
    ["a search with signs", { search: ' Müller & Söhne, 50% + "x" #1 ' }],
    [
      "filters of every kind, two on one column",
      {
        filters: [
          filter("status", "is-not", ["on hold", "late"]),
          filter("amount", "between", [-5, 10.5]),
          { ...filter("amount", "is-not", -7), id: "amount-2" },
          filter("due", "from", "2026-12-24"),
          filter("tags", "include-all", ["a,b", "c&d", "+e"]),
          filter("sent", "is", false),
          filter("page", "at-most", 3),
          filter("-odd, one", "is", "-!a"),
          filter("number", "not-contains", 'é, & "quoted" \\ *'),
        ],
      },
    ],
    ["empty and not empty", { filters: [filter("due", "empty"), filter("tags", "not-empty")] }],
    ["several texts", { filters: [filter("number", "contains", ["a", "b c"])] }],
    [
      "a sort by two columns with odd names",
      {
        sort: [
          { column: "-odd, one", direction: "ascending" },
          { column: "page", direction: "descending" },
        ],
      },
    ],
    [
      "columns",
      {
        hidden: ["due", "-odd, one"],
        order: ["notes", "-odd, one", "due"],
        pinned: { start: ["number"], end: ["-odd, one", "notes"] },
      },
    ],
    ["a page of all", { page: 12, pageSize: "all" }],
  ])("%s", (_, state) => {
    const text = there(state);
    expect(back(`?${text}`)).toEqual({ ...back(""), ...state });
    // In an address as a browser writes it, too.
    expect(back(new URL(`https://a.example/?${text}`).search)).toEqual({ ...back(""), ...state });
    expect(there(back(text))).toBe(text);
  });

  it("keeps an operator that its kind has no sign for", () => {
    const own: DataColumn<Invoice>[] = [
      { id: "code", header: "Code", filter: { kind: "number", operators: ["starts", "last"] } },
    ];
    const filters = [filter("code", "starts", 12), { ...filter("code", "last", 7), id: "code-2" }];
    const text = tableToSearch({ filters }, { columns: own });
    expect(tableFromSearch(text, { columns: own }).filters).toEqual(filters);
  });

  it("keeps two tables on a page apart", () => {
    const one = there({ page: 2, search: "a" }, { prefix: "a-" });
    const both = there({ page: 3, search: "b" }, { prefix: "b-", search: one });
    expect(both).toBe("a-q=a&a-page=2&b-q=b&b-page=3");
    expect(back(both, { prefix: "a-" })).toMatchObject({ page: 2, search: "a" });
    expect(back(both, { prefix: "b-" })).toMatchObject({ page: 3, search: "b" });
    expect(there({}, { prefix: "b-", search: both })).toBe(one);
  });
});
