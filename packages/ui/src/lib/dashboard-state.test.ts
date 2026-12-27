import { describe, expect, it } from "vitest";
import {
  type DashboardOptions,
  dashboardStateToQuery,
  parseDashboardState,
} from "./dashboard-state.js";
import { resolvePeriod } from "./date-periods.js";
import type { QueryField } from "./query-conditions.js";

const fields: QueryField[] = [
  {
    id: "country",
    label: "Country",
    kind: "choice",
    options: [
      { value: "de", label: "Germany" },
      { value: "it", label: "Italy" },
      { value: "fr", label: "France" },
    ],
  },
  { id: "device", label: "Device", kind: "choice", options: [{ value: "phone", label: "Phone" }] },
  { id: "total", label: "Total", kind: "number" },
  { id: "due", label: "Due", kind: "date" },
  { id: "name", label: "Name", kind: "text" },
  { id: "paid", label: "Paid", kind: "boolean" },
  { id: "tags", label: "Tags", kind: "choice", multiple: true },
];
const options: DashboardOptions = { fields };
const is = (field: string, value: unknown, operator = "is") => ({
  id: field,
  field,
  operator,
  value,
});
const de = is("country", ["de"]);
/** As a browser hands it on: with the signs that it writes in its own way. */
const opened = (query: string) => new URL(`https://a.example/${query}`).search;
const there = (query: string, given = options) => parseDashboardState(opened(query), given);
const dropped = (query: string, given = options) =>
  parseDashboardState(query, given).dropped.map(({ label, text }) => `${label}: ${text}`);

describe("there and back", () => {
  it("goes for every kind of field, and writes what people can read", () => {
    const state = {
      period: { preset: "last-7-days", compare: "previous-year", bucket: "day" },
      filters: [
        is("country", ["de", "it"]),
        is("device", ["phone"], "is-not"),
        is("total", [-5, 20], "between"),
        is("due", "2026-03-01", "before"),
        is("name", 'a "b": c,d&e=f', "contains"),
        is("paid", true),
        is("tags", ["new", "vip"], "include-all"),
      ],
      selection: { "chart:a": "north:1", row: "7,8%" },
    } as const;
    const query = dashboardStateToQuery(state, options);
    expect(query).toMatch(
      /^\?period=last-7-days&compare=previous-year&bucket=day&country=de,it&-device=phone&total=-5\.\.20&/,
    );
    expect(there(query)).toEqual({ ...state, dropped: [] });
  });

  it("goes for options with any sign in them", () => {
    const odd = ["a,b", "-x", "c++", "ä b", "🇩🇪", "עברית", 'q"t', "a=b&c#d", "back\\slash", "50%"];
    const given = {
      fields: [
        {
          id: "x y",
          label: "X",
          kind: "choice",
          options: odd.map((value) => ({ value, label: value })),
        },
      ],
    } as const;
    for (const value of odd) {
      for (const operator of ["is", "is-not"]) {
        const filters = [is("x y", [value], operator)];
        const query = dashboardStateToQuery({ filters }, given);
        expect(there(query, given), query).toMatchObject({ filters, dropped: [] });
      }
    }
  });

  it("goes for texts with any sign in them, and very long ones", () => {
    const odd = [
      "-x",
      "a+b",
      " a ",
      "%",
      "%zz",
      "a..b",
      "👩‍👩‍👧",
      "עברית",
      ">5",
      "(x)y",
      "*",
      "a\nb",
      '"',
    ];
    for (const value of [...odd, "null", "#a&b=c", "x".repeat(5000)]) {
      for (const operator of ["is", "is-not", "contains", "not-contains", "starts", "ends"]) {
        const filters = [is("name", value, operator)];
        const query = dashboardStateToQuery({ filters }, options);
        expect(there(query), query).toMatchObject({ filters, dropped: [] });
      }
    }
  });

  it("goes for dates, with an open side, in their order", () => {
    const state = {
      period: { start: "2026-01-01", end: null, compare: { start: null, end: "2025-12-31" } },
    };
    const query = dashboardStateToQuery(state, options);
    expect(query).toBe("?period=2026-01-01..&compare=..2025-12-31");
    expect(there(query).period).toEqual(state.period);
    const turned = { start: "2026-02-01", end: "2026-01-01" };
    const right = { start: "2026-01-01", end: "2026-02-01" };
    expect(dashboardStateToQuery({ period: turned }, options)).toBe(
      "?period=2026-01-01..2026-02-01",
    );
    expect(there("?period=2026-02-01..2026-01-01").period).toEqual(right);
  });

  it("can write the days of a preset, for a link that shows the same tomorrow", () => {
    const period = { preset: "last-7-days", compare: "previous-period" } as const;
    expect(dashboardStateToQuery({ period }, options)).toBe(
      "?period=last-7-days&compare=previous-period",
    );
    // Over the night in which most of Europe changes its clocks.
    const days = resolvePeriod(period, "2026-03-31");
    const fixed = days && { period: { ...days.current, compare: days.previous ?? undefined } };
    expect(dashboardStateToQuery(fixed ?? {}, options)).toBe(
      "?period=2026-03-25..2026-03-31&compare=2026-03-18..2026-03-24",
    );
  });

  it("gives one choice one address, whatever was pressed first", () => {
    const filters = [is("country", ["it", "de", "it"])];
    expect(dashboardStateToQuery({ filters }, options)).toBe("?country=de,it");
    expect(there("?country=it,de,it").filters).toEqual([is("country", ["de", "it"])]);
    // Without a list of options nobody knows an order.
    expect(there("?tags=b,a,b").filters).toEqual([is("tags", ["b", "a"], "include")]);
    const selection = { b: "2", c: "3", a: "1" };
    expect(dashboardStateToQuery({ selection }, options)).toBe("?mark=a:1,b:2,c:3");
    // One value may stand without a list, and a range may begin where it ends.
    expect(dashboardStateToQuery({ filters: [is("country", "de")] }, options)).toBe("?country=de");
    const range = [is("total", [5, 5], "between")];
    expect(dashboardStateToQuery({ filters: range }, options)).toBe("?total=5..5");
    expect(there("?total=5..5").filters).toEqual(range);
  });

  it("takes a number for an option that is written as one", () => {
    const sizes = ["10", "20"].map((value) => ({ value, label: `${value} rooms` }));
    const given = {
      fields: [{ id: "size", label: "Size", kind: "choice", options: sizes }],
    } as const;
    const query = dashboardStateToQuery({ filters: [is("size", [20, 10])] }, given);
    expect(query).toBe("?size=10,20");
    expect(there(query, given).filters).toEqual([is("size", ["10", "20"])]);
  });

  it("knows a preset of the app, and a field that is called like a parameter", () => {
    const own: DashboardOptions = {
      fields: [
        { id: "period", label: "Period", kind: "text" },
        { id: "-x", label: "X", kind: "text" },
      ],
      presets: [{ id: "half", label: "First half", date: (today) => today }],
    };
    const state = { period: { preset: "half" }, filters: [is("period", "a"), is("-x", "b")] };
    const query = dashboardStateToQuery(state, own);
    expect(query).toBe("?period=half&_period=a&_-x=b");
    expect(there(query, own)).toMatchObject({ ...state, dropped: [] });
  });

  it("knows an operator of the field's own", () => {
    const last = { value: "last", label: "is in the last days", needsValue: true };
    const own = {
      fields: [{ id: "due", label: "Due", kind: "date", operators: ["is", last] }],
    } as const;
    const filters = [is("due", 7, "last")];
    expect(dashboardStateToQuery({ filters }, own)).toBe("?due=%28last%297");
    expect(there("?due=(last)7", own).filters).toEqual(filters);
  });
});

describe("the defaults", () => {
  const usual: DashboardOptions = {
    fields,
    defaults: {
      period: { preset: "this-month", compare: "previous-period" },
      filters: [{ ...de, id: "x" }],
      selection: { row: "1" },
    },
  };

  it("stay out of the address, and one that was taken away is said", () => {
    expect(dashboardStateToQuery({}, usual)).toBe("");
    const start = parseDashboardState("", usual);
    expect(dashboardStateToQuery(start, usual)).toBe("");
    expect(start.filters).toEqual([de]);
    const away = { period: { preset: "this-month" }, filters: [], selection: {} };
    const query = dashboardStateToQuery(away, usual);
    expect(query).toBe("?compare=none&country=&mark=");
    expect(parseDashboardState(query, usual)).toEqual({ ...away, dropped: [] });
  });

  it("are told from another value, and from the same one turned round", () => {
    const filters = [is("country", ["de"], "is-not")];
    expect(dashboardStateToQuery({ filters }, usual)).toBe("?-country=de");
    expect(parseDashboardState("?-country=de", usual).filters).toEqual(filters);
    expect(dashboardStateToQuery({ filters: [is("country", ["it"])] }, usual)).toBe("?country=it");
    const turned: DashboardOptions = { fields, defaults: { filters } };
    expect(dashboardStateToQuery({ filters }, turned)).toBe("");
    expect(parseDashboardState("", turned).filters).toEqual(filters);
  });

  it("take a step of the chart away, and leave out a filter that isn't whole", () => {
    const weekly = { fields, defaults: { period: { preset: "today", bucket: "week" } } } as const;
    expect(parseDashboardState("bucket=", weekly)).toMatchObject({
      period: { preset: "today" },
      dropped: [],
    });
    const half = { fields, defaults: { filters: [is("name", "", "contains")] } };
    expect(parseDashboardState("", half).filters).toEqual([]);
  });

  it("count where a link says only what nobody knows", () => {
    const read = parseDashboardState("period=soon&country=xx&mark=nothing", usual);
    expect(read).toMatchObject({
      period: { preset: "this-month" },
      filters: [de],
      selection: { row: "1" },
    });
    expect(read.dropped).toHaveLength(3);
  });
});

describe("what a link says that nobody knows", () => {
  it("is left out and named, the rest stays", () => {
    const read = parseDashboardState(
      "period=last-2-weeks&compare=x&bucket=year&country=de,xx&device=tv&total=abc&mark=a:1,nocolon,%:1,b:2:3,:4&utm=1",
      options,
    );
    expect(read.period).toEqual({ preset: "last-30-days" });
    expect(read.filters).toEqual([de]);
    expect(read.selection).toEqual({ a: "1" });
    expect(read.dropped).toEqual([
      { name: "period", label: "period", text: "last-2-weeks" },
      { name: "compare", label: "compare", text: "x" },
      { name: "bucket", label: "bucket", text: "year" },
      { name: "country", label: "Country", text: "xx" },
      { name: "device", label: "Device", text: "tv" },
      { name: "total", label: "Total", text: "abc" },
      { name: "mark", label: "mark", text: "nocolon, %:1, b:2:3, :4" },
    ]);
  });

  it("has no dates that no calendar has", () => {
    for (const bad of [
      "2026-02-31..",
      "..",
      "a..b",
      "2026-01-01..x",
      "2026-01-01",
      "2026-01-01..2026-01-02..",
    ]) {
      expect(dropped(`period=${bad}`)).toEqual([`period: ${bad}`]);
    }
  });

  it("is nothing where a form sent an empty field", () => {
    const empty = "period=&compare=&bucket=&country=&-country=&name=&total=&mark=";
    expect(parseDashboardState(empty, options)).toEqual({
      ...parseDashboardState("", options),
      dropped: [],
    });
    expect(parseDashboardState({ total: undefined }, options).dropped).toEqual([]);
  });

  it("is what comes second, but a form may tick two options", () => {
    const twice =
      "period=today&period=yesterday&country=it&country=de&name=a&name=b&mark=a:1&mark=b:2";
    const read = parseDashboardState(twice, options);
    expect(read).toMatchObject({
      period: { preset: "today" },
      filters: [is("country", ["de", "it"]), is("name", "a")],
      selection: { a: "1" },
    });
    expect(read.dropped.map(({ text }) => text)).toEqual(["yesterday", "b", "b:2"]);
    expect(parseDashboardState("country=de&-country=it", options)).toMatchObject({
      filters: [is("country", ["it"], "is-not")],
      dropped: [{ text: "de" }],
    });
  });

  it("is found in every form that a server hands a query on in", () => {
    const right = { filters: [is("country", ["de", "it"])], dropped: [{ text: "xx" }] };
    for (const search of [
      "?country=de&country=it&name=&total=xx",
      new URLSearchParams("country=de&country=it&total=xx"),
      { country: ["de", "it"], name: undefined, total: "xx" },
    ]) {
      expect(parseDashboardState(search, options)).toMatchObject(right);
    }
  });

  it("isn't two words without quotes, as a hand or a form writes them", () => {
    expect(there("?name=anna%20smith").filters).toEqual([is("name", "anna smith")]);
    expect(there("?name=a+country:de").filters).toEqual([is("name", "a country:de")]);
  });

  it("is short, however long the link", () => {
    const long = `country=${"👩‍👩‍👧".repeat(500)}&${"mark=x&".repeat(500)}`;
    const texts = parseDashboardState(long, options).dropped.map(({ text }) => text);
    expect(texts).toHaveLength(2);
    for (const text of texts) {
      expect([...text]).toHaveLength(61);
      expect(text).toBe(text.replace(/\p{Cs}/gu, "?"));
    }
  });
});

describe("the query of a state", () => {
  it("has no filter with an operator or a value that the field hasn't", () => {
    const filters = [is("name", "x", "bogus"), is("total", "abc"), is("gone", "x")];
    expect(dashboardStateToQuery({ filters }, options)).toBe("");
  });

  it("has the newest of two filters for a field that is whole", () => {
    const filters = [de, is("country", ["it"]), is("country", [])];
    expect(dashboardStateToQuery({ filters }, options)).toBe("?country=it");
  });

  it("has a mark without a value", () => {
    expect(dashboardStateToQuery({ selection: { a: "" } }, options)).toBe("?mark=a:");
    expect(parseDashboardState("mark=a:", options).selection).toEqual({ a: "" });
  });

  it("stands apart from another on the page, and keeps what isn't its own", () => {
    const [ours, theirs] = [
      { ...options, prefix: "a-" },
      { ...options, prefix: "b-" },
    ];
    const search = "utm_source=x%2By&country=fr&b-country=it&a-country=fr";
    const query = dashboardStateToQuery({ filters: [de] }, { ...ours, search });
    expect(query).toBe("?utm_source=x%2By&country=fr&b-country=it&a-country=de");
    expect(parseDashboardState(query, ours).filters).toEqual([de]);
    expect(parseDashboardState(query, theirs).filters).toEqual([is("country", ["it"])]);
    const not = dashboardStateToQuery({ filters: [is("country", ["de"], "is-not")] }, ours);
    expect(not).toBe("?a--country=de");
  });
});
