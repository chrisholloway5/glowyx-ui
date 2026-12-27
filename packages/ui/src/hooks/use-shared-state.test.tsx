import { act, render, renderHook, screen } from "@testing-library/react";
import { StrictMode } from "react";
import { renderToString } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createSharedState, type SharedState, useSharedState } from "./use-shared-state.js";

interface Cart {
  items: string[];
  price: number;
}

const renders: Record<string, number> = {};
const count = (name: string) => {
  renders[name] = (renders[name] ?? 0) + 1;
};

function Count({ store }: { store: SharedState<number> }) {
  const [value] = useSharedState(store);
  count("count");
  return <output>{value}</output>;
}

function Price({ store }: { store: SharedState<Cart> }) {
  const [price] = useSharedState(store, (now) => now.price);
  count("price");
  return <output>{price}</output>;
}

function Items({ store }: { store: SharedState<Cart> }) {
  const [items] = useSharedState(store, (now) => now.items);
  count("items");
  return <output>{items.join(",")}</output>;
}

/** Makes a new list at each call, as a filter or a map does. */
function Names({
  store,
  same,
}: {
  store: SharedState<Cart>;
  same?: ((a: string[], b: string[]) => boolean) | undefined;
}) {
  const [names] = useSharedState(store, (now) => now.items.map((item) => item.toUpperCase()), same);
  count("names");
  return <output>{names.join(",")}</output>;
}

const sets: unknown[] = [];

function Watch({ store }: { store: SharedState<number> }) {
  const [, set] = useSharedState(store);
  sets.push(set);
  return null;
}

const sameList = (a: string[], b: string[]) => a.join(",") === b.join(",");
const shown = () => screen.getAllByRole("status").map((each) => each.textContent);

beforeEach(() => {
  for (const name of Object.keys(renders)) delete renders[name];
  sets.length = 0;
});

describe("useSharedState", () => {
  it("shows the same change in two components", () => {
    const store = createSharedState(0);
    render([<Count key="a" store={store} />, <Count key="b" store={store} />]);
    expect(shown()).toEqual(["0", "0"]);
    act(() => store.set(1));
    expect(shown()).toEqual(["1", "1"]);
  });

  it("takes a new value from the value now, and works without the store", () => {
    const store = createSharedState(0);
    const { get, set, reset, subscribe } = store;
    const listener = vi.fn();
    subscribe(listener);
    set((now) => now + 1);
    expect(get()).toBe(1);
    expect(listener).toHaveBeenCalledTimes(1);
    reset();
    expect(get()).toBe(0);
    expect(listener).toHaveBeenCalledTimes(2);
  });

  it("renders again only the component whose part changed", () => {
    const store = createSharedState<Cart>({ items: ["cup"], price: 5 });
    render([<Items key="a" store={store} />, <Price key="b" store={store} />]);
    expect(shown()).toEqual(["cup", "5"]);
    expect(renders).toEqual({ items: 1, price: 1 });

    act(() => store.set({ items: ["cup", "pot"], price: 5 }));
    expect(shown()).toEqual(["cup,pot", "5"]);
    expect(renders).toEqual({ items: 2, price: 1 });
  });

  it("doesn't render for ever for a select that makes a new list at each call", () => {
    const store = createSharedState<Cart>({ items: ["cup"], price: 5 });
    render(<Names store={store} same={sameList} />);
    expect(shown()).toEqual(["CUP"]);
    expect(renders.names).toBe(1);

    // A change elsewhere in the store: the select makes a new list, and `same` says it is the same.
    act(() => store.set({ items: ["cup"], price: 6 }));
    expect(renders.names).toBe(1);
    expect(shown()).toEqual(["CUP"]);
  });

  it("uses a `same` given later at the next change of the store", () => {
    const store = createSharedState<Cart>({ items: ["cup"], price: 5 });
    const { rerender } = render(<Names store={store} />);
    expect(renders.names).toBe(1);

    rerender(<Names store={store} same={sameList} />);
    // The store's value hasn't changed, so the answer the component has is kept.
    expect(renders.names).toBe(2);

    act(() => store.set({ items: ["cup"], price: 6 }));
    expect(renders.names).toBe(2);
    expect(shown()).toEqual(["CUP"]);
  });

  it("asks a select again that chooses by a prop", () => {
    const store = createSharedState<Cart>({ items: ["cup", "pot"], price: 5 });
    const { result, rerender } = renderHook(
      ({ at }) => useSharedState(store, (now) => now.items[at])[0],
      { initialProps: { at: 0 } },
    );
    expect(result.current).toBe("cup");
    rerender({ at: 1 });
    expect(result.current).toBe("pot");
  });

  it("chooses the part on a server too", () => {
    const store = createSharedState<Cart>({ items: ["cup", "pot"], price: 5 });
    expect(renderToString(<Price store={store} />)).toBe("<output>5</output>");
    expect(renderToString(<Names store={store} />)).toBe("<output>CUP,POT</output>");
  });

  it("tells nobody for a value that is the same", () => {
    const store = createSharedState<Cart>({ items: ["cup"], price: 5 });
    const listener = vi.fn();
    store.subscribe(listener);
    act(() => store.set(store.get()));
    act(() => store.set((now) => now));
    expect(listener).not.toHaveBeenCalled();
    act(() => store.set({ items: ["cup"], price: 6 }));
    expect(listener).toHaveBeenCalledTimes(1);
  });

  it("breaks nothing when a listener is added while the others are being told", () => {
    const store = createSharedState(0);
    const late = vi.fn();
    store.subscribe(() => store.subscribe(late));
    act(() => store.set(1));
    // The one added while the others are being told hears of the next change, not of this one.
    expect(late).not.toHaveBeenCalled();
    act(() => store.set(2));
    expect(late).toHaveBeenCalledTimes(1);
  });

  it("listens for nothing after the component is gone", () => {
    const store = createSharedState(0);
    const first = render(<Count store={store} />);
    first.unmount();
    act(() => store.set(1));
    expect(store.get()).toBe(1);
    render(<Count store={store} />);
    expect(shown()).toEqual(["1"]);
  });

  it("gives the first value on a server, and the same in the first render of the browser", () => {
    const store = createSharedState(0);
    // A set on the server is lost, so the page of one person never carries another's.
    store.set(7);
    expect(renderToString(<Count store={store} />)).toBe("<output>0</output>");

    // The page the server sent, as React finds it when it takes it over.
    const box = document.createElement("div");
    const sent = document.createElement("output");
    sent.textContent = "0";
    box.append(sent);
    document.body.append(box);

    render(<Count store={store} />, { container: box, hydrate: true });
    // React keeps the server's answer until it has taken the page over, and then the real one.
    expect(box.textContent).toBe("7");
    act(() => store.set(8));
    expect(box.textContent).toBe("8");
  });

  it("does nothing for a set on a server, and says so in development", () => {
    const store = createSharedState(0);
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    vi.stubGlobal("window", undefined);
    store.set(1);
    store.reset();
    expect(store.get()).toBe(0);
    expect(warn).toHaveBeenCalledTimes(2);
    vi.unstubAllGlobals();
    act(() => store.set(1));
    expect(store.get()).toBe(1);
  });

  it("brings the first value back with reset", () => {
    const store = createSharedState(0);
    render(<Count store={store} />);
    act(() => store.set(5));
    expect(shown()).toEqual(["5"]);
    act(() => store.reset());
    expect(shown()).toEqual(["0"]);
  });

  it("gives the same set at every render", () => {
    const store = createSharedState(0);
    const { rerender } = render(<Watch store={store} />);
    rerender(<Watch store={store} />);
    expect(sets).toHaveLength(2);
    expect(sets[0]).toBe(sets[1]);
  });

  it("works in StrictMode, where the effects run twice", () => {
    const store = createSharedState(0);
    render(
      <StrictMode>
        <Count store={store} />
      </StrictMode>,
    );
    act(() => store.set(1));
    expect(shown()).toEqual(["1"]);
  });
});
