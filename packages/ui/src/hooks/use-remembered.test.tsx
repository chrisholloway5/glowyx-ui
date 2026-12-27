import { act, render, renderHook, screen } from "@testing-library/react";
import { StrictMode, useEffect, useState } from "react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { encodeRemembered } from "../lib/remembered.js";
import {
  type RememberedStore,
  type UseRememberedOptions,
  useRemembered,
} from "./use-remembered.js";

const NOW = new Date("2026-05-04T09:00:00Z").getTime();
const DAY = 86_400_000;

// A key for each test: what couldn't be stored stays in memory for as long as the page.
let count = 0;
let key = "";

type Options = Partial<UseRememberedOptions<number>>;

const use = (name: string | undefined, options: Options = {}) =>
  renderHook(
    (props: { name: string | undefined; options: Options }) =>
      useRemembered<number>(props.name, { defaultValue: 240, ...props.options }),
    { initialProps: { name, options }, wrapper: StrictMode },
  );

const pass = (ms: number) => act(() => vi.advanceTimersByTimeAsync(ms));
const store = (value: unknown, version?: number) =>
  localStorage.setItem(key, encodeRemembered(value, version));
const storedValue = () => JSON.parse(localStorage.getItem(key) ?? "null")?.value;

/** An account that answers after a while. */
function account(text: string | null, after = 50) {
  let changed: (() => void) | undefined;
  const wait = () => new Promise((resolve) => setTimeout(resolve, after));
  const own = {
    text,
    get: vi.fn(async () => {
      await wait();
      return own.text;
    }),
    set: vi.fn(async (_key: string, next: string | null) => {
      await wait();
      own.text = next;
    }),
    subscribe: (callback: () => void) => {
      changed = callback;
      return () => {
        changed = undefined;
      };
    },
    change: (next: string) => {
      own.text = next;
      changed?.();
    },
    followed: () => changed !== undefined,
  };
  return own satisfies RememberedStore;
}

const log: string[] = [];

function Panel({ name, options }: { name: string | undefined; options?: Options }) {
  const { value, known } = useRemembered<number>(name, { defaultValue: 240, ...options });
  log.push(`${value} ${known}`);
  return (
    <output>
      {value} {String(known)}
    </output>
  );
}

/** As apps do it: what is worked out from the value goes into state of their own. */
function Basket({ name, from }: { name: string; from: "defaultValue" | "serverValue" }) {
  const { value } = useRemembered<string[]>(name, { defaultValue: [], [from]: [] });
  const [lines, setLines] = useState<string[]>();
  log.push("basket");
  // Once too often, it would never end, so this one stops by itself.
  useEffect(() => {
    if (log.length < 50) setLines([...value]);
  }, [value]);
  return <output>{lines?.length}</output>;
}

function Child({ set }: { set: (value: number) => void }) {
  useEffect(() => set(500), [set]);
  return null;
}

function Parent() {
  const { value, setValue } = useRemembered(key, { defaultValue: 240 });
  return (
    <>
      <output>{value}</output>
      <Child set={setValue} />
    </>
  );
}

beforeEach(() => {
  count += 1;
  key = `width-${count}`;
  log.length = 0;
  vi.useFakeTimers({ now: NOW });
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  localStorage.clear();
  sessionStorage.clear();
});

describe("useRemembered", () => {
  it("gives the default, then what is set, and stores it 200 ms later", async () => {
    const { result } = use(key);
    expect(result.current).toMatchObject({ value: 240, known: true });
    act(() => result.current.setValue(300));
    act(() => result.current.setValue((last) => last + 1));
    act(() => result.current.setValue((last) => last + 1));
    expect(result.current.value).toBe(302);
    await pass(199);
    expect(localStorage.getItem(key)).toBeNull();
    await pass(1);
    expect(storedValue()).toBe(302);
    expect(result.current.value).toBe(302);
  });

  it("has the stored value in its first render in the browser", () => {
    store(300);
    render(<Panel name={key} />);
    expect(log).toEqual(["300 true"]);
  });

  it("hydrates with known false and no mismatch, and holds transitions for that frame", async () => {
    store(300);
    const box = document.body.appendChild(document.createElement("div"));
    box.innerHTML = renderToString(<Panel name={key} />);
    expect(box).toHaveTextContent("240 false");
    log.length = 0;
    const onRecoverableError = vi.fn();
    const root = await act(async () =>
      hydrateRoot(box, <Panel name={key} />, { onRecoverableError }),
    );
    // Each once or twice: React renders again when a render sets state.
    expect([...new Set(log)]).toEqual(["240 false", "300 true"]);
    expect(onRecoverableError).not.toHaveBeenCalled();
    expect(document.documentElement).toHaveAttribute("data-restoring");
    await pass(100);
    expect(document.documentElement).not.toHaveAttribute("data-restoring");
    act(() => root.unmount());
    box.remove();
  });

  it("is known on a server that has read the value itself", () => {
    expect(renderToString(<Panel name={key} options={{ serverValue: 300 }} />)).toContain("300");
    expect(log).toEqual(["300 true"]);
  });

  it("writes at once when the page is left", () => {
    const { result } = use(key);
    act(() => result.current.setValue(300));
    act(() => void window.dispatchEvent(new Event("pagehide")));
    expect(storedValue()).toBe(300);
  });

  it("forgets", async () => {
    store(300);
    const { result } = use(key);
    act(() => result.current.forget());
    expect(result.current.value).toBe(240);
    await pass(200);
    expect(localStorage.getItem(key)).toBeNull();
  });

  it("takes another version for absent, and shows a stored null", () => {
    store(300, 1);
    const { result, rerender } = use(key, { version: 1 });
    expect(result.current.value).toBe(300);
    rerender({ name: key, options: { version: 2 } });
    expect(result.current).toMatchObject({ value: 240, known: true });

    localStorage.setItem(`${key}-null`, encodeRemembered(null, undefined));
    const other = renderHook(() =>
      useRemembered<string | null>(`${key}-null`, { defaultValue: "all" }),
    );
    expect(other.result.current.value).toBeNull();
  });

  it("expires after its days", () => {
    store(300);
    vi.setSystemTime(NOW + 31 * DAY);
    expect(use(key, { days: 30 }).result.current.value).toBe(240);
    expect(use(key).result.current.value).toBe(300);
  });

  it("stands days and a version that aren't numbers", () => {
    store(300);
    expect(use(key, { days: Number.NaN }).result.current.value).toBe(240);
    expect(use(key, { version: Number.NaN }).result.current.value).toBe(240);
  });

  it("takes what parse refuses, and what isn't ours, for absent", () => {
    store("wide");
    const parse = (raw: unknown) => (typeof raw === "number" ? raw : undefined);
    expect(use(key, { parse }).result.current.value).toBe(240);
    localStorage.setItem(`${key}-b`, "dark");
    expect(use(`${key}-b`).result.current.value).toBe(240);
  });

  it("falls back to memory when storage throws, for both pieces", async () => {
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("denied");
    });
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("denied");
    });
    const { result, unmount } = use(key);
    expect(result.current).toMatchObject({ value: 240, known: true });
    act(() => result.current.setValue(300));
    await pass(1000);
    expect(result.current.value).toBe(300);
    unmount();
    expect(use(key).result.current.value).toBe(300);
  });

  it("follows another piece with the same key, and another tab", () => {
    const one = use(key);
    const two = use(key);
    const apart = use(key, { store: "session" });
    act(() => one.result.current.setValue(300));
    expect(two.result.current.value).toBe(300);
    expect(apart.result.current.value).toBe(240);
    act(() => void window.dispatchEvent(new Event("pagehide")));
    store(400);
    act(() => void window.dispatchEvent(new StorageEvent("storage", { key })));
    expect(one.result.current.value).toBe(400);
    expect(two.result.current.value).toBe(400);
  });

  it("is plain state without a key, each its own, known on a server too", async () => {
    const write = vi.spyOn(Storage.prototype, "setItem");
    const one = use(undefined);
    const two = use(undefined);
    act(() => one.result.current.setValue(300));
    await pass(1000);
    expect(one.result.current).toMatchObject({ value: 300, known: true });
    expect(two.result.current.value).toBe(240);
    expect(write).not.toHaveBeenCalled();
    renderToString(<Panel name={undefined} />);
    expect(log).toEqual(["240 true"]);
  });

  it("reads anew for another key", () => {
    store(300);
    const { result, rerender } = use(key);
    rerender({ name: `${key}-other`, options: {} });
    expect(result.current.value).toBe(240);
    act(() => result.current.setValue(500));
    rerender({ name: key, options: {} });
    expect(result.current.value).toBe(300);
  });

  it("gives the same object until another is stored, and functions that stay", () => {
    store({ sort: "name" });
    const { result, rerender } = renderHook(() =>
      useRemembered<{ sort: string }>(key, {
        defaultValue: { sort: "date" },
        parse: (raw) => raw as { sort: string },
      }),
    );
    const first = result.current;
    rerender();
    expect(result.current.value).toBe(first.value);
    expect(result.current.setValue).toBe(first.setValue);
    expect(result.current.forget).toBe(first.forget);
  });

  it("gives the same default while it says the same, though each render writes it anew", () => {
    for (const from of ["defaultValue", "serverValue"] as const) {
      log.length = 0;
      const { unmount } = render(<Basket name={key} from={from} />);
      expect(screen.getByRole("status")).toHaveTextContent("0");
      expect(log.length).toBeLessThan(5);
      unmount();
    }
  });

  it("gives another default when it says something else, or can't be compared", () => {
    const { result, rerender } = renderHook(
      ({ to }: { to: unknown }) => useRemembered<unknown>(key, { defaultValue: to }).value,
      { initialProps: { to: { sort: { by: "name" }, tags: ["a"] } as unknown } },
    );
    const first = result.current;
    rerender({ to: { sort: { by: "name" }, tags: ["a"] } });
    expect(result.current).toBe(first);
    const others = [
      { sort: { by: "date" }, tags: ["a"] },
      { sort: { by: "name" }, tags: ["a", "b"] },
      { sort: { by: "name" } },
      { sort: { by: "name" }, tags: undefined },
      ["a"],
      { 0: "a" },
      new Date(1),
      new Date(2),
      new Map([["a", 1]]),
      new Map([["a", 2]]),
      null,
      Number.NaN,
    ];
    for (const to of others) {
      rerender({ to });
      expect(result.current).toBe(to);
    }
    const round: Record<string, unknown> = {};
    round.self = round;
    const roundToo: Record<string, unknown> = {};
    roundToo.self = roundToo;
    rerender({ to: round });
    rerender({ to: roundToo });
    expect(result.current).toBe(roundToo);
  });

  it("goes back to the same default when what is stored is forgotten", () => {
    const { result } = renderHook(() => useRemembered<string[]>(key, { defaultValue: [] }));
    const first = result.current.value;
    act(() => result.current.setValue(["tea"]));
    expect(result.current.value).toEqual(["tea"]);
    act(() => result.current.forget());
    expect(result.current.value).toBe(first);
  });

  it("lets a child set it in its first effect", () => {
    render(<Parent />);
    expect(screen.getByRole("status")).toHaveTextContent("500");
  });

  it("keeps what rememberedScript wrote on html true", () => {
    const name = `data-remembered-${key}`;
    store(300);
    document.documentElement.setAttribute(name, "300");
    const { result } = use(key);
    act(() => result.current.setValue(320));
    expect(document.documentElement).toHaveAttribute(name, "320");
    act(() => result.current.forget());
    expect(document.documentElement).not.toHaveAttribute(name);
    act(() => result.current.setValue(330));
    expect(document.documentElement).not.toHaveAttribute(name);
  });
});

describe("useRemembered with a cookie", () => {
  it("stores it for the whole site, and notices a change when the tab is shown again", async () => {
    const write = vi.spyOn(Document.prototype, "cookie", "set");
    const { result } = use(key, { store: "cookie", days: 30 });
    act(() => result.current.setValue(300));
    await pass(200);
    expect(write).toHaveBeenLastCalledWith(
      expect.stringMatching(/^width-\d+=.*; path=\/; max-age=2592000; samesite=lax$/),
    );
    write.mockRestore();
    // biome-ignore lint/suspicious/noDocumentCookie: another tab does it.
    document.cookie = `${key}=${encodeURIComponent(encodeRemembered(400, undefined))}; path=/`;
    act(() => void document.dispatchEvent(new Event("visibilitychange")));
    expect(result.current.value).toBe(400);
    act(() => result.current.forget());
    await pass(200);
    expect(document.cookie).not.toContain(key);
  });

  it("keeps in memory what the browser drops without a word", async () => {
    vi.spyOn(Document.prototype, "cookie", "set").mockImplementation(() => {});
    const { result } = use(key, { store: "cookie" });
    act(() => result.current.setValue(300));
    await pass(1000);
    expect(result.current.value).toBe(300);
  });
});

describe("useRemembered with a store of one's own", () => {
  it("is unknown until the answer comes", async () => {
    const own = account(encodeRemembered(300, undefined));
    const { result } = use(key, { store: own });
    expect(result.current).toMatchObject({ value: 240, known: false });
    await pass(50);
    expect(result.current).toMatchObject({ value: 300, known: true });
  });

  it("waits 3 seconds at most, and still takes a later answer", async () => {
    const own = account(encodeRemembered(300, undefined), 5000);
    const { result } = use(key, { store: own });
    await pass(2999);
    expect(result.current.known).toBe(false);
    await pass(1);
    expect(result.current).toMatchObject({ value: 240, known: true });
    await pass(2000);
    expect(result.current.value).toBe(300);
  });

  it("doesn't let a late answer undo what was set meanwhile", async () => {
    const own = account(encodeRemembered(300, undefined), 500);
    const { result } = use(key, { store: own });
    act(() => result.current.setValue(500));
    expect(result.current).toMatchObject({ value: 500, known: true });
    await pass(5000);
    expect(result.current.value).toBe(500);
    expect(JSON.parse(own.text ?? "").value).toBe(500);
  });

  it("doesn't ask for the old value while the new one is on its way", async () => {
    const own = account(encodeRemembered(300, undefined), 500);
    const first = use(key, { store: own });
    await pass(500);
    act(() => first.result.current.setValue(500));
    first.unmount();
    const { result } = use(key, { store: own });
    await pass(600);
    expect(result.current.value).toBe(500);
    await pass(5000);
    expect(result.current.value).toBe(500);
  });

  it("stands a store that fails", async () => {
    const own: RememberedStore = {
      get: () => Promise.reject(new Error("offline")),
      set: () => Promise.reject(new Error("offline")),
    };
    const { result, unmount } = use(key, { store: own });
    await pass(0);
    expect(result.current).toMatchObject({ value: 240, known: true });
    act(() => result.current.setValue(300));
    await pass(1000);
    unmount();
    const again = use(key, { store: own });
    await pass(1000);
    expect(again.result.current.value).toBe(300);
  });

  it("asks again when the store says that something changed, until it unmounts", async () => {
    const own = account(null);
    const { result, unmount } = use(key, { store: own });
    await pass(50);
    act(() => own.change(encodeRemembered(400, undefined)));
    await pass(50);
    expect(result.current.value).toBe(400);
    unmount();
    expect(own.followed()).toBe(false);
  });

  it("counts on from what the server has read while the answer isn't there", async () => {
    const { result } = use(key, { store: account(null), serverValue: 300 });
    act(() => result.current.setValue((last) => last + 10));
    expect(result.current.value).toBe(310);
  });

  it("sends one write after the other, so that the last one wins", async () => {
    const own = account(null);
    const waits = [1000, 10];
    own.set.mockImplementation(async (_key, next) => {
      await new Promise((resolve) => setTimeout(resolve, waits.shift()));
      own.text = next;
    });
    const { result } = use(key, { store: own });
    await pass(50);
    act(() => result.current.setValue(300));
    await pass(250);
    act(() => result.current.setValue(400));
    await pass(3000);
    expect(own.set).toHaveBeenCalledTimes(2);
    expect(JSON.parse(own.text ?? "").value).toBe(400);
  });

  it("doesn't wait for the write before when the page is left", async () => {
    const own = account(null, 1000);
    const { result } = use(key, { store: own });
    act(() => result.current.setValue(300));
    await pass(250);
    act(() => result.current.setValue(400));
    vi.spyOn(document, "visibilityState", "get").mockReturnValue("hidden");
    act(() => {
      window.dispatchEvent(new Event("pagehide"));
      document.dispatchEvent(new Event("visibilitychange"));
    });
    expect(own.set).toHaveBeenCalledTimes(2);
    expect(JSON.parse(own.set.mock.lastCall?.[1] ?? "").value).toBe(400);
  });

  it("stays with the first of the stores that a render writes", async () => {
    const get = vi.fn(async () => encodeRemembered(300, undefined));
    const { result, rerender } = use(key, { store: { get, set: () => {} } });
    await pass(0);
    const asked = get.mock.calls.length;
    for (let i = 0; i < 5; i += 1) {
      rerender({ name: key, options: { store: { get, set: () => {} } } });
      await pass(0);
    }
    expect(get).toHaveBeenCalledTimes(asked);
    expect(result.current.value).toBe(300);
  });
});
