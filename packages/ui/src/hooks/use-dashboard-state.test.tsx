import { act, render, renderHook } from "@testing-library/react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, onTestFinished, vi } from "vitest";
import {
  type DashboardOptions,
  dashboardStateToQuery,
  parseDashboardState,
} from "../lib/dashboard-state.js";
import { describeDashboardState } from "../lib/dashboard-words.js";
import { type UseDashboardStateOptions, useDashboardState } from "./use-dashboard-state.js";

const schema = {
  country: {
    kind: "options",
    values: ["de", "it", "fr"],
    label: "Country",
    names: { de: "Germany", it: "Italy", fr: "France" },
  },
  device: { kind: "options", values: ["phone", "desk"], names: { phone: "on phones" } },
  total: { kind: "number", label: "Total" },
  due: { kind: "date", label: "Due" },
  name: { kind: "text", label: "Name" },
} as const;
const options: DashboardOptions = { schema };
const hookOptions: UseDashboardStateOptions = { schema, locale: "en-US" };

beforeEach(() => {
  vi.useFakeTimers();
  history.replaceState(null, "", "/page");
});
afterEach(() => {
  act(() => vi.runAllTimers());
  vi.useRealTimers();
});

function Line({ initial }: { initial?: string }) {
  return <p>{useDashboardState({ ...hookOptions, initial }).describe()}</p>;
}

const later = () => act(() => vi.advanceTimersByTime(400));
const use = (more: Partial<UseDashboardStateOptions> = {}) =>
  renderHook(() => useDashboardState({ ...hookOptions, ...more }));

describe("parseDashboardState and dashboardStateToQuery", () => {
  it("go there and back for all kinds", () => {
    const state = {
      period: { preset: "last-7-days", compare: "previous-year", bucket: "day" },
      filters: [
        { id: "country", field: "country", operator: "is", value: ["de", "it"] },
        { id: "device", field: "device", operator: "is-not", value: ["phone"] },
        { id: "total", field: "total", operator: "between", value: [-5, 20] },
        { id: "due", field: "due", operator: "before", value: "2026-03-01" },
        { id: "name", field: "name", operator: "contains", value: 'a "b": c,d&e=f' },
      ],
      selection: { "chart:a": "north:1", row: "7" },
    } as const;
    const query = dashboardStateToQuery(state, options);
    expect(query).toContain("country=de,it");
    expect(query).toContain("-device=phone");
    expect(parseDashboardState(query, options)).toEqual({ ...state, dropped: [] });
  });

  it("keep dates as dates, with an open side", () => {
    const state = {
      period: { start: "2026-01-01", end: null, compare: { start: null, end: "2025-12-31" } },
    };
    const query = dashboardStateToQuery(state, options);
    expect(query).toBe("?period=2026-01-01..&compare=..2025-12-31");
    expect(parseDashboardState(query, options).period).toEqual(state.period);
  });

  it("leave the defaults out, and say when one is taken away", () => {
    const with_: DashboardOptions = {
      schema,
      defaults: {
        period: { preset: "this-month", compare: "previous-period" },
        filters: [{ id: "x", field: "country", operator: "is", value: ["de"] }],
        selection: { row: "1" },
      },
    };
    expect(dashboardStateToQuery({}, with_)).toBe("");
    const start = parseDashboardState("", with_);
    expect(dashboardStateToQuery(start, with_)).toBe("");
    expect(start.filters).toEqual([
      { id: "country", field: "country", operator: "is", value: ["de"] },
    ]);
    const away = { period: { preset: "this-month" }, filters: [], selection: {} };
    const query = dashboardStateToQuery(away, with_);
    expect(query).toBe("?compare=none&country=&mark=");
    expect(parseDashboardState(query, with_)).toEqual({ ...away, dropped: [] });
    const not = { filters: [{ id: "c", field: "country", operator: "is-not", value: ["de"] }] };
    expect(dashboardStateToQuery(not, with_)).toBe("?-country=de");
    expect(parseDashboardState("?-country=de", with_).filters[0]?.operator).toBe("is-not");
  });

  it("drop what an old link says that is unknown, and name it", () => {
    const read = parseDashboardState(
      "period=last-2-weeks&compare=x&bucket=year&country=de,xx&device=tv&total=abc&mark=nocolon&mark=%:1&utm=1",
      options,
    );
    expect(read.period).toEqual({ preset: "last-30-days" });
    expect(read.filters).toEqual([
      { id: "country", field: "country", operator: "is", value: ["de"] },
    ]);
    expect(read.selection).toEqual({});
    expect(read.dropped).toEqual([
      "period: last-2-weeks",
      "compare: x",
      "bucket: year",
      "Country: xx",
      "device: tv",
      "Total: abc",
      "mark: nocolon",
      "mark: %:1",
    ]);
  });

  it("refuse dates that are none", () => {
    for (const bad of ["2026-02-31..", "..", "a..b", "2026-01-01..2026-01-02..2026-01-03"]) {
      expect(parseDashboardState({ period: bad }, options).dropped).toEqual([`period: ${bad}`]);
    }
  });

  it("know a preset of the app, and a field that is called like a parameter", () => {
    const own: DashboardOptions = {
      schema: { period: { kind: "text" }, mark: { kind: "text" } },
      presets: [{ id: "half", label: "First half", date: (today) => today }],
    };
    const state = {
      period: { preset: "half" },
      filters: [{ id: "period", field: "period", operator: "is", value: "a" }],
    };
    const query = dashboardStateToQuery(state, own);
    expect(query).toBe("?period=half&_period=a");
    expect(parseDashboardState(query, own)).toMatchObject({ ...state, dropped: [] });
  });
});

describe("the edges of an address", () => {
  it("writes nothing for an operator nobody knows, and takes text that says two things as none", () => {
    const bogus = [{ id: "a", field: "name", operator: "bogus", value: "x" }];
    expect(dashboardStateToQuery({ filters: bogus }, options)).toBe("");
    for (const bad of ["a b", "a name:b"]) {
      expect(parseDashboardState({ name: bad }, options).dropped).toEqual([`Name: ${bad}`]);
    }
    expect(parseDashboardState({ total: "1,x" }, options).filters).toEqual([]);
    expect(parseDashboardState({ country: "xx,yy", total: undefined }, options)).toMatchObject({
      filters: [],
      dropped: ["Country: xx,yy"],
    });
  });

  it("tells another value of a default filter from the default, also turned round", () => {
    const de = { id: "c", field: "country", operator: "is", value: ["de"] };
    const usual: DashboardOptions = { schema, defaults: { filters: [de] } };
    const it_ = { ...de, value: ["it"] };
    expect(dashboardStateToQuery({ filters: [it_] }, usual)).toBe("?country=it");
    const not = { ...de, operator: "is-not" };
    const turned: DashboardOptions = { schema, defaults: { filters: [not] } };
    expect(dashboardStateToQuery({ filters: [not] }, turned)).toBe("");
    expect(parseDashboardState("", turned).filters[0]?.operator).toBe("is-not");
  });

  it("orders the marks by their names, takes a step away, and reads a mark without a value", () => {
    expect(dashboardStateToQuery({ selection: { b: "2", a: "1" } }, options)).toBe(
      "?mark=a:1&mark=b:2",
    );
    const weekly: DashboardOptions = {
      schema,
      defaults: { period: { preset: "today", bucket: "week" } },
    };
    expect(parseDashboardState("bucket=", weekly)).toMatchObject({
      period: { preset: "today" },
      dropped: [],
    });
    expect(parseDashboardState("mark=a:", options).selection).toEqual({ a: "" });
    expect(parseDashboardState("period=2026-01-01..x", options).dropped).toEqual([
      "period: 2026-01-01..x",
    ]);
    const half = { id: "n", field: "name", operator: "contains", value: "" };
    expect(parseDashboardState("", { schema, defaults: { filters: [half] } }).filters).toEqual([]);
  });
});

describe("describeDashboardState", () => {
  const is = (field: string, value: unknown, operator = "is") => ({
    id: field,
    field,
    operator,
    value,
  });

  it("says ids and values as they are where nothing names them", () => {
    const state = {
      period: { preset: "half" },
      filters: [is("device", ["desk", "phone"]), is("old", "x"), is("due", "2026-03-01")],
    };
    expect(describeDashboardState(state, { schema })).toBe(
      "half, desk or on phones, old is x, Due is Mar 1, 2026",
    );
    expect(describeDashboardState(state, { schema: { device: { kind: "options" } } })).toBe(
      "half, desk or phone, old is x, due is 2026-03-01",
    );
  });

  it("names the field where an operator isn't plain, and a preset of the app", () => {
    const state = {
      period: { preset: "half" },
      filters: [is("country", ["de"], "empty"), is("country", "it", "starts")],
    };
    expect(
      describeDashboardState(state, {
        schema,
        presets: [{ id: "half", label: "First half", date: (today) => today }],
      }),
    ).toBe("First half, Country is empty, Country starts with Italy");
    const plain = { period: { preset: "today" }, filters: [is("country", "xx", "starts")] };
    expect(
      describeDashboardState(plain, {
        schema: { country: { kind: "options", values: ["xx"] } },
      }),
    ).toBe("Today, country starts with xx");
  });
});

describe("useDashboardState", () => {
  it("writes a choice as a new step, and typing into the same one", () => {
    const { result } = use();
    const steps = history.length;
    act(() => result.current.toggleFilter("country", "de"));
    expect(location.search).toBe("?country=de");
    expect(history.length).toBe(steps + 1);
    act(() => result.current.setFilter("name", { operator: "contains", value: "a" }));
    act(() => result.current.setFilter("name", { operator: "contains", value: "ab" }));
    later();
    expect(location.search).toBe("?country=de&name=*ab*");
    expect(history.length).toBe(steps + 1);
    act(() => result.current.setFilter("due", { operator: "is", value: "2026-03-01" }));
    expect(history.length).toBe(steps + 2);
    act(() => result.current.setFilter("total", { operator: "more", value: 5 }));
    later();
    expect(history.length).toBe(steps + 2);
    act(() => result.current.setPeriod({ preset: "today" }, { history: "replace" }));
    later();
    expect(history.length).toBe(steps + 2);
    expect(result.current.query).toBe(location.search);
  });

  it("is back where it was after two toggles, and follows the Back button", () => {
    const { result } = use();
    act(() => result.current.toggleFilter("country", "de"));
    act(() => result.current.toggleFilter("country", "it"));
    expect(result.current.filters[0]?.value).toEqual(["de", "it"]);
    act(() => result.current.toggleFilter("country", "it"));
    act(() => result.current.toggleFilter("country", "de"));
    expect(result.current.filters).toEqual([]);
    expect(result.current.isDefault).toBe(true);
    act(() => {
      history.replaceState(null, "", "/page?country=fr");
      dispatchEvent(new PopStateEvent("popstate"));
    });
    expect(result.current.filters[0]?.value).toEqual(["fr"]);
  });

  it("toggles a number, and starts anew over another operator", () => {
    const { result } = use();
    act(() => result.current.toggleFilter("total", 5));
    expect(result.current.filters[0]).toMatchObject({ operator: "is", value: 5 });
    act(() => result.current.toggleFilter("total", 5));
    expect(result.current.filters).toEqual([]);
    act(() => result.current.setFilter("country", { operator: "is-not", value: ["de"] }));
    act(() => result.current.toggleFilter("country", "de"));
    expect(result.current.filters[0]).toMatchObject({ operator: "is", value: ["de"] });
  });

  it("takes a filter away with null or an unfinished one, and leaves the others", () => {
    const { result } = use();
    act(() => result.current.toggleFilter("country", "de"));
    act(() => result.current.toggleFilter("device", "phone"));
    act(() => result.current.setFilter("country", null));
    expect(result.current.filters.map((each) => each.field)).toEqual(["device"]);
    act(() => result.current.setFilter("device", { operator: "is", value: [] }));
    expect(result.current.filters).toEqual([]);
  });

  it("marks and unmarks, changes several at once, applies a view and clears", () => {
    const { result } = use();
    act(() => result.current.setSelection("row", "1"));
    act(() => result.current.setSelection("bar", "x"));
    act(() => result.current.setSelection("row", null));
    expect(result.current.selection).toEqual({ bar: "x" });
    const steps = history.length;
    act(() => result.current.set({ period: { preset: "today" }, selection: {} }));
    expect(history.length).toBe(steps + 1);
    expect(location.search).toBe("?period=today");
    expect(result.current.queryFor({ selection: { a: "1" } })).toBe("?period=today&mark=a:1");
    expect(result.current.normalize("?mark=a:1&period=last-30-days&utm=2")).toBe("?mark=a:1");
    act(() => result.current.apply("?country=it&utm=2"));
    expect(location.search).toBe("?country=it");
    act(() => result.current.clear());
    expect(location.search).toBe("");
  });

  it("keeps other parameters, and names what it left out until the next change", () => {
    history.replaceState(null, "", "/page?utm=1&country=xx");
    const { result } = use();
    expect(result.current.dropped).toEqual(["Country: xx"]);
    expect(result.current.isDefault).toBe(true);
    act(() => result.current.toggleFilter("device", "desk"));
    expect(location.search).toBe("?utm=1&device=desk");
    expect(result.current.dropped).toEqual([]);
  });

  it("hands the same setters and state back until something changes", () => {
    const { result, rerender } = use();
    const first = result.current;
    rerender();
    expect(result.current.filters).toBe(first.filters);
    expect(result.current.setFilter).toBe(first.setFilter);
    expect(result.current.toggleFilter).toBe(first.toggleFilter);
    expect(result.current.set).toBe(first.set);
    expect(result.current.setPeriod).toBe(first.setPeriod);
    expect(result.current.setSelection).toBe(first.setSelection);
  });

  it("follows other defaults that the app gives", () => {
    const { result, rerender } = renderHook(
      (preset: string) => useDashboardState({ ...hookOptions, defaults: { period: { preset } } }),
      { initialProps: "today" },
    );
    expect(result.current.period).toEqual({ preset: "today" });
    rerender("yesterday");
    expect(result.current.period).toEqual({ preset: "yesterday" });
  });

  it("leaves the address alone in memory", () => {
    const { result } = use({ store: "memory", initial: "?country=de&utm=1" });
    expect(result.current.query).toBe("?country=de");
    act(() => result.current.toggleFilter("country", "it"));
    later();
    expect(result.current.query).toBe("?country=de,it");
    expect(location.search).toBe("");
  });

  it("lets a router write, and is pending while it is at work", async () => {
    let done = () => {};
    const navigate = vi.fn(() => new Promise<void>((resolve) => (done = resolve)));
    const { result } = use({ navigate });
    act(() => result.current.toggleFilter("country", "de"));
    expect(navigate).toHaveBeenCalledWith("?country=de", "push");
    expect(result.current.filters).toHaveLength(1);
    expect(result.current.pending).toBe(true);
    await act(async () => done());
    expect(result.current.pending).toBe(false);
  });

  it("describes period, comparison and filters", () => {
    const { result } = use({ store: "memory" });
    expect(result.current.describe()).toBe("Last 30 days");
    act(() => result.current.toggleFilter("country", "de"));
    act(() => result.current.toggleFilter("device", "phone"));
    expect(result.current.describe()).toBe("Last 30 days, Germany, on phones");
    act(() =>
      result.current.set({
        period: { start: "2026-01-01", end: "2026-01-31", compare: "previous-year" },
        filters: [
          { id: "a", field: "country", operator: "is-not", value: ["de", "it"] },
          { id: "b", field: "total", operator: "more", value: 1000 },
          { id: "c", field: "name", operator: "empty" },
        ],
      }),
    );
    expect(result.current.describe()).toMatch(
      /^Jan 1\s?–\s?31, 2026, compared with the year before, not Germany or Italy, Total is more than 1,000, Name is empty$/,
    );
    act(() =>
      result.current.setPeriod({ preset: "today", compare: { start: "2025-01-01", end: null } }),
    );
    expect(result.current.describe()).toContain("Today, compared with Jan 1, 2025 –");
  });

  it("takes the words of the app", () => {
    const { result } = use({
      store: "memory",
      locale: "de-DE",
      initial: "?compare=previous-period&-country=de",
      labels: {
        presets: { "last-30-days": "Letzte 30 Tage" },
        comparisons: {
          "previous-period": "Zeitraum davor",
          "previous-year": "Vorjahr",
          "same-weekdays": "Wochentage",
        },
        comparedWith: (what) => `verglichen mit ${what}`,
        not: (what) => `nicht ${what}`,
      },
    });
    expect(result.current.describe()).toBe(
      "Letzte 30 Tage, verglichen mit Zeitraum davor und nicht Germany",
    );
  });

  it("draws the defaults or `initial` on a server, and hydrates without a difference", async () => {
    const html = renderToString(<Line initial="?country=de" />);
    expect(html).toContain("Last 30 days, Germany");
    history.replaceState(null, "", "/page?country=de");
    const box = document.body.appendChild(document.createElement("div"));
    box.innerHTML = html;
    const problems: unknown[] = [];
    const root = await act(async () =>
      hydrateRoot(box, <Line initial="?country=de" />, {
        onRecoverableError: (error) => problems.push(error),
      }),
    );
    onTestFinished(() => {
      act(() => root.unmount());
      box.remove();
    });
    expect(problems).toEqual([]);
    expect(box.textContent).toBe("Last 30 days, Germany");
  });

  it("shows the address after the first render when the server had none", () => {
    history.replaceState(null, "", "/page?country=fr");
    expect(renderToString(<Line />)).toContain("Last 30 days<");
    expect(render(<Line />).container.textContent).toBe("Last 30 days, France");
  });
});
