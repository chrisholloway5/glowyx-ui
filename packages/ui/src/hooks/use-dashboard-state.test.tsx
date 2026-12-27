import { act, render, renderHook, screen } from "@testing-library/react";
import { version } from "react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, onTestFinished, vi } from "vitest";
import type { QueryField } from "../lib/query-conditions.js";
import { addressField, useAddressState } from "./use-address-state.js";
import { type UseDashboardStateOptions, useDashboardState } from "./use-dashboard-state.js";

const option = (value: string, label: string) => ({ value, label });
const fields: QueryField[] = [
  {
    id: "country",
    label: "Country",
    kind: "choice",
    options: [option("de", "Germany"), option("it", "Italy"), option("fr", "France")],
  },
  {
    id: "device",
    label: "Device",
    kind: "choice",
    options: [option("phone", "Phone"), option("desk", "Desk")],
  },
  { id: "total", label: "Total", kind: "number" },
  { id: "due", label: "Due", kind: "date" },
  { id: "name", label: "Name", kind: "text" },
  { id: "paid", label: "Paid", kind: "boolean" },
  { id: "tags", label: "Tags", kind: "choice", multiple: true },
];
const hookOptions: UseDashboardStateOptions = {
  fields,
  locale: "en-US",
  labels: { values: { device: { phone: "on phones" } } },
};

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

function Typed({ store }: { store: "address" | "memory" }) {
  const { filters, setFilter } = useDashboardState({ ...hookOptions, store });
  return (
    <input
      aria-label={store}
      value={String(filters[0]?.value ?? "")}
      onChange={({ target }) => setFilter("name", { operator: "is", value: target.value })}
    />
  );
}

const later = () => act(() => vi.advanceTimersByTime(400));
const use = (more: Partial<UseDashboardStateOptions> = {}) =>
  renderHook(() => useDashboardState({ ...hookOptions, ...more }));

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
    expect(location.search).toContain("?period=today&");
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

  it("toggles a yes or no, and one of several tags with the operator that they have", () => {
    const { result } = use();
    act(() => result.current.toggleFilter("paid", true));
    expect(result.current.filters[0]).toMatchObject({ operator: "is", value: true });
    act(() => result.current.toggleFilter("paid", true));
    act(() => result.current.toggleFilter("tags", "new"));
    act(() => result.current.toggleFilter("tags", "vip"));
    expect(result.current.filters).toEqual([
      { id: "tags", field: "tags", operator: "include", value: ["new", "vip"] },
    ]);
    act(() => result.current.toggleFilter("tags", "new"));
    expect(location.search).toBe("?tags=vip");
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
    expect(result.current.queryFor({ period: undefined })).toBe("?period=today");
    act(() => result.current.set({ period: undefined, selection: { a: "1" } }));
    expect(location.search).toBe("?period=today&mark=a:1");
    expect(result.current.normalize("?mark=a:1&period=last-30-days&utm=2")).toBe("?mark=a:1");
    act(() => result.current.apply("?period=last-30-days&country=it,de&utm=2"));
    expect(location.search).toBe("?country=de,it");
    act(() => result.current.clear());
    expect(location.search).toBe("");
  });

  it("keeps other parameters and the hash, and names what it left out until the next change", () => {
    history.replaceState(null, "", "/page?utm=a%2Bb&x=%E0%A4%A&country=xx&utm=2#part?country=it");
    const { result } = use();
    expect(result.current.dropped).toEqual([{ name: "country", label: "Country", text: "xx" }]);
    expect(result.current.isDefault).toBe(true);
    act(() => result.current.toggleFilter("device", "desk"));
    expect(location.search).toBe("?utm=a%2Bb&x=%E0%A4%A&utm=2&device=desk");
    expect(location.hash).toBe("#part?country=it");
    expect(result.current.dropped).toEqual([]);
  });

  it("names what a saved view asks for that is gone, as with its link", () => {
    for (const store of ["address", "memory"] as const) {
      const { result, unmount } = use({ store });
      act(() => result.current.apply("?country=xx&device=desk"));
      expect(result.current.dropped).toEqual([{ name: "country", label: "Country", text: "xx" }]);
      expect(result.current.query).toBe("?device=desk");
      act(() => result.current.clear());
      expect(result.current.dropped).toEqual([]);
      unmount();
    }
  });

  it("shares the address with other state of the page, such as a time window", () => {
    const { result } = renderHook(() => ({
      page: useDashboardState(hookOptions),
      window: useAddressState({ last: addressField.integer(900) }),
    }));
    act(() => result.current.window[1]({ last: 3600 }));
    act(() => result.current.page.toggleFilter("country", "de"));
    expect(location.search).toBe("?last=3600&country=de");
    act(() => result.current.page.clear());
    expect(location.search).toBe("?last=3600");
  });

  it("adds no step to the history where a change asks for none", () => {
    const { result } = use();
    const steps = history.length;
    const how = { history: "replace" } as const;
    act(() => result.current.toggleFilter("country", "de", how));
    act(() => result.current.setSelection("row", "1", how));
    act(() => result.current.set({ period: { preset: "today" } }, how));
    later();
    expect(location.search).toBe("?period=today&country=de&mark=row:1");
    act(() => result.current.apply("?country=it", how));
    later();
    expect(location.search).toBe("?country=it");
    expect(history.length).toBe(steps);
    act(() =>
      result.current.setFilter("name", { operator: "is", value: "a" }, { history: "push" }),
    );
    expect(history.length).toBe(steps + 1);
  });

  it("is one state for all on the page, also while somebody types, and two with a prefix", () => {
    const [bar, card, other] = [use(), use(), use({ prefix: "b-" })];
    act(() => bar.result.current.setFilter("name", { operator: "contains", value: "oak" }));
    expect(location.search).toBe("");
    expect(card.result.current.filters).toHaveLength(1);
    act(() => card.result.current.toggleFilter("country", "de"));
    act(() => other.result.current.toggleFilter("country", "it"));
    expect(location.search).toBe("?country=de&name=*oak*&b-country=it");
    expect(bar.result.current.query).toBe("?country=de&name=*oak*");
    act(() => other.result.current.clear());
    expect(bar.result.current.filters).toHaveLength(2);
  });

  it("hands the same setters and state back until something changes", () => {
    // An app may well write its options into the component.
    const { result, rerender } = renderHook(() =>
      useDashboardState({
        fields: fields.map((field) => ({ ...field })),
        defaults: { filters: [{ id: "a", field: "name", operator: "is", value: "x" }] },
      }),
    );
    const first = result.current;
    rerender();
    for (const [name, value] of Object.entries(result.current)) {
      // These three are read while drawing, and so they change with what is drawn.
      if (["describe", "queryFor", "normalize"].includes(name)) continue;
      expect(value, name).toBe(first[name as keyof typeof first]);
    }
    act(() => result.current.toggleFilter("country", "de"));
    expect(result.current.filters).not.toBe(first.filters);
    expect(result.current.period).toBe(first.period);
    expect(result.current.selection).toBe(first.selection);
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

  it("leaves the address alone in memory, and isn't drawn again when it changes", () => {
    let draws = 0;
    const { result } = renderHook(() => {
      draws += 1;
      return useDashboardState({
        ...hookOptions,
        store: "memory",
        initial: "?country=de&utm=1",
      });
    });
    expect(result.current.query).toBe("?country=de");
    act(() => result.current.toggleFilter("country", "it"));
    later();
    expect(result.current.query).toBe("?country=de,it");
    expect(location.search).toBe("");
    const before = draws;
    act(() => {
      history.replaceState(null, "", "/page?country=fr");
      dispatchEvent(new PopStateEvent("popstate"));
    });
    expect(result.current.query).toBe("?country=de,it");
    expect(draws).toBe(before);
  });

  it("shows a typed letter at once, wherever the state is kept", () => {
    for (const store of ["address", "memory"] as const) {
      render(<Typed store={store} />);
      const box = screen.getByLabelText<HTMLInputElement>(store);
      const type = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")?.set;
      // Without act, which would wait for whatever comes later: the next letter doesn't.
      vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", false);
      type?.call(box, "a");
      box.dispatchEvent(new Event("input", { bubbles: true }));
      expect(box.value, store).toBe("a");
      vi.unstubAllGlobals();
    }
  });

  it("lets a router write, and is pending while it is at work", async () => {
    history.replaceState(null, "", "/page?utm=1#part");
    let done = () => {};
    const navigate = vi.fn(() => new Promise<void>((resolve) => (done = resolve)));
    const { result } = use({ navigate });
    expect(result.current.pending).toBe(false);
    act(() => result.current.toggleFilter("country", "de"));
    expect(navigate).toHaveBeenCalledWith("?utm=1&country=de", "push");
    expect(result.current.filters).toHaveLength(1);
    // React 18 doesn't wait for a promise. There a router is at work while it draws in a transition.
    expect(result.current.pending).toBe(!version.startsWith("18."));
    await act(async () => done());
    expect(result.current.pending).toBe(false);
  });

  it("forgets no change that comes while the router is still at the one before", () => {
    const asked: string[] = [];
    const { result } = use({ navigate: (search) => void asked.push(search) });
    act(() => result.current.toggleFilter("country", "de"));
    act(() => result.current.toggleFilter("device", "phone"));
    act(() => result.current.setFilter("name", { operator: "is", value: "a" }));
    act(() => result.current.setFilter("name", { operator: "is", value: "ab" }));
    later();
    expect(asked).toEqual([
      "?country=de",
      "?country=de&device=phone",
      "?country=de&device=phone&name=ab",
    ]);
    act(() => history.replaceState(null, "", `/page${asked.at(-1)}`));
    later();
    expect(result.current.query).toBe("?country=de&device=phone&name=ab");
    expect(asked).toHaveLength(3);
    act(() => {
      history.replaceState(null, "", "/page?country=de");
      dispatchEvent(new PopStateEvent("popstate"));
    });
    expect(result.current.query).toBe("?country=de");
  });

  it("describes what is chosen, in the words and the language of the app", () => {
    const { result } = use({
      store: "memory",
      locale: "de-DE",
      initial: "?-device=phone&total=>1000",
      labels: { not: (what) => `nicht ${what}`, conditions: { operators: { more: "über" } } },
    });
    expect(result.current.describe()).toBe("Last 30 days, nicht Phone und Total über 1.000");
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
