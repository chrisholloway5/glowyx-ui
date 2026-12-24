import { act, renderHook } from "@testing-library/react";
import { StrictMode } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useWakeLock } from "./use-wake-lock.js";

class Lock extends EventTarget {
  released = false;
  release = vi.fn(async () => this.end());
  /** What the browser does by itself. */
  end() {
    if (this.released) return;
    this.released = true;
    this.dispatchEvent(new Event("release"));
  }
}

interface Question {
  give: () => Promise<Lock>;
  refuse: () => Promise<void>;
}
let asked: Question[];
let locks: Lock[];
const held = () => locks.filter((lock) => !lock.released).length;

beforeEach(() => {
  asked = [];
  locks = [];
  const request = () =>
    new Promise<Lock>((resolve, reject) => {
      asked.push({
        give: async () => {
          const lock = new Lock();
          locks.push(lock);
          await act(async () => resolve(lock));
          return lock;
        },
        refuse: () =>
          act(async () => reject(new DOMException("The battery is low.", "NotAllowedError"))),
      });
    });
  Object.defineProperty(navigator, "wakeLock", { value: { request }, configurable: true });
});
afterEach(() => {
  Reflect.deleteProperty(navigator, "wakeLock");
  Reflect.deleteProperty(document, "visibilityState");
});

/** As browsers do: whoever hides the page loses the lock. */
function show(visible: boolean) {
  act(() => {
    Object.defineProperty(document, "visibilityState", {
      value: visible ? "visible" : "hidden",
      configurable: true,
    });
    if (!visible) for (const lock of locks) lock.end();
    document.dispatchEvent(new Event("visibilitychange"));
  });
}

const use = (wanted = true) =>
  renderHook((props: { wanted: boolean }) => useWakeLock(props.wanted), {
    initialProps: { wanted },
  });

function Probe() {
  const { active, supported } = useWakeLock(true);
  return <p>{`${active} ${supported}`}</p>;
}

const question = (at: number) => asked[at] as Question;

describe("useWakeLock", () => {
  it("holds the screen while it is wanted, and says so only once it does", async () => {
    const { result, rerender, unmount } = use(false);
    expect(asked).toHaveLength(0);
    expect(result.current).toEqual({ active: false, supported: true, error: undefined });

    rerender({ wanted: true });
    expect(result.current.active).toBe(false);
    await question(0).give();
    expect(result.current.active).toBe(true);

    rerender({ wanted: false });
    expect(result.current.active).toBe(false);
    expect(held()).toBe(0);

    rerender({ wanted: true });
    await question(1).give();
    unmount();
    expect(held()).toBe(0);
  });

  it("asks again when the page is seen again", async () => {
    const { result } = use();
    await question(0).give();
    show(false);
    expect(result.current.active).toBe(false);
    expect(asked).toHaveLength(1);
    show(true);
    expect(asked).toHaveLength(2);
    await question(1).give();
    expect(result.current.active).toBe(true);
  });

  it("gives a late lock back when it isn't wanted any more", async () => {
    const { result, rerender } = use();
    rerender({ wanted: false });
    const late = await question(0).give();
    expect(late.released).toBe(true);
    expect(result.current.active).toBe(false);
  });

  it("keeps the newer lock when an earlier answer comes late", async () => {
    const { result } = use();
    show(false);
    show(true);
    await question(1).give();
    await question(0).refuse();
    expect(result.current).toEqual({ active: true, supported: true, error: undefined });
  });

  it("shares one lock, which goes with the last who wants it", async () => {
    const first = use();
    const second = use();
    const third = use(false);
    expect(asked).toHaveLength(1);
    await question(0).give();
    expect([first, second, third].map(({ result }) => result.current.active)).toEqual([
      true,
      true,
      false,
    ]);
    first.unmount();
    expect(held()).toBe(1);
    second.rerender({ wanted: false });
    expect(held()).toBe(0);
  });

  it("says why it was refused, and tries again only at the next return", async () => {
    const { result } = use();
    await question(0).refuse();
    expect(result.current.active).toBe(false);
    expect(result.current.error?.name).toBe("NotAllowedError");
    expect(asked).toHaveLength(1);

    show(false);
    show(true);
    expect(result.current.error).toBeUndefined();
    await question(1).give();
    expect(result.current).toEqual({ active: true, supported: true, error: undefined });
  });

  it("notices when the device takes the lock away, and doesn't fight for it", async () => {
    const { result } = use();
    const lock = await question(0).give();
    act(() => lock.end());
    expect(result.current.active).toBe(false);
    expect(asked).toHaveLength(1);
  });

  it("asks again for the next who wants it, after a refusal or a loss", async () => {
    const first = use();
    await question(0).refuse();
    const second = use();
    expect(asked).toHaveLength(2);
    // The old refusal isn't the answer to the new question.
    expect(second.result.current.error).toBeUndefined();
    const lock = await question(1).give();
    expect([first, second].map(({ result }) => result.current.active)).toEqual([true, true]);

    act(() => lock.end());
    const third = use();
    await question(2).give();
    expect(third.result.current.active).toBe(true);
    first.unmount();
    second.unmount();
    expect(held()).toBe(1);
    third.unmount();
    expect(held()).toBe(0);
  });

  it("holds one lock in StrictMode", async () => {
    const { result, unmount } = renderHook(() => useWakeLock(true), { wrapper: StrictMode });
    for (const { give } of asked) await give();
    expect(result.current.active).toBe(true);
    expect(held()).toBe(1);
    unmount();
    expect(held()).toBe(0);
  });

  it("does nothing where it is missing", () => {
    Reflect.deleteProperty(navigator, "wakeLock");
    const { result, unmount } = use();
    expect(result.current).toEqual({ active: false, supported: false, error: undefined });
    unmount();
  });

  it("doesn't know yet on a server", () => {
    expect(renderToString(<Probe />)).toBe("<p>false undefined</p>");
  });
});
