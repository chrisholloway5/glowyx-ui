import { act, renderHook } from "@testing-library/react";
import { StrictMode } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { type UseNotificationOptions, useNotification } from "./use-notification.js";

/** What the made-up system shows now, in the order they were shown. */
let shown: FakeNotification[] = [];
/** The permission of the made-up browser. */
let permission: NotificationPermission = "granted";
/** Set when the constructor throws, as Chrome on Android does. */
let broken = false;
/** Set while a message is made for the worker, which does not go through the constructor. */
let inWorker = false;
/** Whether the tab is in front. */
let state: DocumentVisibilityState = "visible";

const ask = vi.fn(async () => permission);

class FakeNotification {
  closed = false;
  onclick: (() => void) | null = null;
  onclose: (() => void) | null = null;

  static get permission(): NotificationPermission {
    return permission;
  }
  static requestPermission = ask;

  constructor(
    readonly title: string,
    readonly options: NotificationOptions = {},
  ) {
    if (broken && !inWorker) throw new TypeError("Notification is broken here");
    shown.push(this);
  }

  get body(): string | undefined {
    return this.options.body;
  }

  get tag(): string | undefined {
    return this.options.tag;
  }

  close() {
    this.closed = true;
    this.onclose?.();
  }
}

interface Registration {
  showNotification: (title: string, options?: NotificationOptions) => Promise<void>;
  getNotifications: (filter?: { tag?: string }) => Promise<FakeNotification[]>;
}

/** A worker that shows what the page could not, and knows its own messages. */
function makeWorker() {
  const registration: Registration = {
    showNotification: vi.fn(async (title: string, options?: NotificationOptions) => {
      inWorker = true;
      try {
        shown.push(new FakeNotification(title, options));
      } finally {
        inWorker = false;
      }
    }),
    getNotifications: vi.fn(async () => shown),
  };
  return { registration, getRegistration: vi.fn(async () => registration) };
}

function setWorker(worker: { getRegistration: () => Promise<Registration | undefined> }) {
  Object.defineProperty(navigator, "serviceWorker", {
    configurable: true,
    writable: true,
    value: worker,
  });
}

/** Leaves the window for another program, or comes back. The tab stays in sight. */
function setFocus(next: boolean) {
  vi.spyOn(document, "hasFocus").mockReturnValue(next);
  act(() => void window.dispatchEvent(new Event(next ? "focus" : "blur")));
}

function setState(next: DocumentVisibilityState) {
  state = next;
  act(() => {
    document.dispatchEvent(new Event("visibilitychange"));
  });
}

const start = (options?: UseNotificationOptions) =>
  renderHook((props: UseNotificationOptions | undefined) => useNotification(props), {
    initialProps: options,
    wrapper: StrictMode,
  });

function Probe() {
  const { notify, clear } = useNotification();
  return <p>{`${typeof notify}${typeof clear}`}</p>;
}

Object.defineProperty(document, "visibilityState", { configurable: true, get: () => state });

describe("useNotification", () => {
  beforeEach(() => {
    shown = [];
    permission = "granted";
    broken = false;
    inWorker = false;
    state = "visible";
    ask.mockClear();
    setWorker({ getRegistration: vi.fn(async () => undefined) });
    vi.stubGlobal("Notification", FakeNotification);
    setFocus(true);
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("shows nothing while the page is seen", async () => {
    const { result } = start();
    await act(async () => expect(await result.current.notify("Export done")).toBe(false));
    expect(shown).toHaveLength(0);
  });

  it("shows while the page is seen when onlyAway is false", async () => {
    const { result } = start({ onlyAway: false });
    await act(async () => expect(await result.current.notify("Export done")).toBe(true));
    expect(shown.map((item) => item.title)).toEqual(["Export done"]);
  });

  it("gives false without permission and does not ask for it", async () => {
    permission = "denied";
    const { result } = start({ onlyAway: false });
    await act(async () => expect(await result.current.notify("Export done")).toBe(false));
    expect(shown).toHaveLength(0);
    expect(ask).not.toHaveBeenCalled();
  });

  it("gives false where there is no Notification at all", async () => {
    vi.stubGlobal("Notification", undefined);
    const { result } = start({ onlyAway: false });
    await act(async () => expect(await result.current.notify("Export done")).toBe(false));
  });

  it("falls back to the worker when the constructor throws", async () => {
    broken = true;
    const worker = makeWorker();
    setWorker(worker);
    setState("hidden");
    const { result } = start();
    await act(async () =>
      expect(await result.current.notify("Export done", { body: "Ready", tag: "export" })).toBe(
        true,
      ),
    );
    expect(worker.registration.showNotification).toHaveBeenCalledWith("Export done", {
      body: "Ready",
      tag: "export",
    });
  });

  it("gives false when the constructor throws and no worker is there", async () => {
    broken = true;
    setState("hidden");
    const { result } = start();
    await act(async () => expect(await result.current.notify("Export done")).toBe(false));
    expect(shown).toHaveLength(0);
  });

  it("gives false when the worker refuses", async () => {
    broken = true;
    setWorker({
      getRegistration: vi.fn(async () => ({
        showNotification: vi.fn(async () => {
          throw new Error("no");
        }),
        getNotifications: vi.fn(async () => []),
      })),
    });
    setState("hidden");
    const { result } = start();
    await act(async () => expect(await result.current.notify("Export done")).toBe(false));
  });

  it("takes the older message back when a newer one has the same tag", async () => {
    setState("hidden");
    const { result } = start();
    await act(async () => expect(await result.current.notify("One", { tag: "job" })).toBe(true));
    await act(async () => expect(await result.current.notify("Two", { tag: "job" })).toBe(true));
    expect(shown.map((item) => [item.title, item.closed])).toEqual([
      ["One", true],
      ["Two", false],
    ]);
  });

  it("takes the older message back when the title and body are the same", async () => {
    setState("hidden");
    const { result } = start();
    await act(async () =>
      expect(await result.current.notify("Done", { body: "Ready" })).toBe(true),
    );
    await act(async () =>
      expect(await result.current.notify("Done", { body: "Ready" })).toBe(true),
    );
    expect(shown.map((item) => item.closed)).toEqual([true, false]);
  });

  it("takes the older one back first, for one that only takes its place makes no sound", async () => {
    setState("hidden");
    const { result } = start();
    await act(async () => void (await result.current.notify("One", { tag: "job" })));
    const older = shown[0] as FakeNotification;
    const close = vi.spyOn(older, "close").mockImplementation(() => {
      expect(shown).toHaveLength(1);
    });
    await act(async () => void (await result.current.notify("Two", { tag: "job" })));
    expect(close).toHaveBeenCalledOnce();
    expect(shown).toHaveLength(2);
  });

  it("gives the system a tag also without one, so that two tabs show one message", async () => {
    setState("hidden");
    const { result } = start();
    await act(async () => void (await result.current.notify("Done", { body: "Ready" })));
    expect(shown[0]?.tag).toBe("Done\nReady");
  });

  it("leaves a message of another body alone", async () => {
    setState("hidden");
    const { result } = start();
    await act(async () => expect(await result.current.notify("Done", { body: "One" })).toBe(true));
    await act(async () => expect(await result.current.notify("Done", { body: "Two" })).toBe(true));
    expect(shown.map((item) => item.closed)).toEqual([false, false]);
  });

  it("takes the messages back when the page is seen again", async () => {
    setState("hidden");
    const { result } = start();
    await act(async () => expect(await result.current.notify("One", { tag: "job" })).toBe(true));
    await act(async () => expect(await result.current.notify("Two", { tag: "other" })).toBe(true));
    setState("visible");
    expect(shown.map((item) => item.closed)).toEqual([true, true]);
  });

  it("takes back what the worker shows when the page is seen again", async () => {
    broken = true;
    const worker = makeWorker();
    setWorker(worker);
    setState("hidden");
    const { result } = start();
    await act(async () => expect(await result.current.notify("Done", { tag: "job" })).toBe(true));
    setState("visible");
    expect(shown[0]?.closed).toBe(true);
  });

  it("takes back one message by its tag and all of them by clear()", async () => {
    setState("hidden");
    const { result } = start();
    await act(async () => expect(await result.current.notify("One", { tag: "job" })).toBe(true));
    await act(async () => expect(await result.current.notify("Two", { tag: "other" })).toBe(true));
    act(() => result.current.clear("job"));
    expect(shown.map((item) => item.closed)).toEqual([true, false]);
    act(() => result.current.clear());
    expect(shown.map((item) => item.closed)).toEqual([true, true]);
  });

  it("brings the tab to the front, closes the message and calls onPress on a press", async () => {
    setState("hidden");
    const onPress = vi.fn();
    const focus = vi.spyOn(window, "focus").mockImplementation(() => {});
    const { result } = start();
    await act(async () => expect(await result.current.notify("Done", { onPress })).toBe(true));
    act(() => shown[0]?.onclick?.());
    expect(focus).toHaveBeenCalled();
    expect(shown[0]?.closed).toBe(true);
    expect(onPress).toHaveBeenCalledOnce();
  });

  it("shows nothing when the page comes back while the registration is looked for", async () => {
    broken = true;
    let release: (value: Registration | undefined) => void = () => {};
    const registration: Registration = {
      showNotification: vi.fn(async () => {}),
      getNotifications: vi.fn(async () => shown),
    };
    setWorker({
      getRegistration: () =>
        new Promise<Registration | undefined>((resolve) => {
          release = resolve;
        }),
    });
    setState("hidden");
    const { result } = start();
    let answer: Promise<boolean> | undefined;
    act(() => {
      answer = result.current.notify("Done");
    });
    setState("visible");
    await act(async () => {
      release(registration);
      expect(await answer).toBe(false);
    });
    expect(registration.showNotification).not.toHaveBeenCalled();
  });

  it("takes it back when the page is seen while the worker shows it", async () => {
    broken = true;
    const worker = makeWorker();
    const show = worker.registration.showNotification;
    worker.registration.showNotification = async (title, options) => {
      await show(title, options);
      setState("visible");
    };
    setWorker(worker);
    setState("hidden");
    const { result } = start();
    await act(async () => void (await result.current.notify("Done")));
    expect(shown.at(-1)?.closed).toBe(true);
  });

  it("leaves a message that is on its way to the rule it started under", async () => {
    broken = true;
    let release: (value: Registration | undefined) => void = () => {};
    const registration: Registration = {
      showNotification: vi.fn(async () => {}),
      getNotifications: vi.fn(async () => shown),
    };
    let first = true;
    setWorker({
      getRegistration: () => {
        if (!first) return Promise.resolve(registration);
        first = false;
        return new Promise<Registration | undefined>((resolve) => {
          release = resolve;
        });
      },
    });
    setState("hidden");
    const { result, rerender } = start();
    let answer: Promise<boolean> | undefined;
    act(() => {
      answer = result.current.notify("Done");
    });
    setState("visible");
    rerender({ onlyAway: false });
    await act(async () => {
      release(registration);
      expect(await answer).toBe(false);
    });
    expect(registration.showNotification).not.toHaveBeenCalled();
    // The new rule decides the next one, so it goes even with the tab in front.
    await act(async () => expect(await result.current.notify("Done again")).toBe(true));
    expect(registration.showNotification).toHaveBeenCalledOnce();
  });

  it("leaves what is shown when the component is gone, until the page is seen again", async () => {
    setState("hidden");
    const { result, unmount } = start();
    await act(async () => expect(await result.current.notify("Done", { tag: "job" })).toBe(true));
    unmount();
    expect(shown[0]?.closed).toBe(false);
    setState("visible");
    expect(shown[0]?.closed).toBe(true);
  });

  it("tells somebody in another program, and takes it back when they return to the window", async () => {
    const { result } = start();
    setFocus(false);
    await act(async () => expect(await result.current.notify("Done")).toBe(true));
    expect(shown[0]?.closed).toBe(false);
    // The tab comes into sight, as when a window is moved. Nobody is in it yet.
    setState("visible");
    expect(shown[0]?.closed).toBe(false);
    setFocus(true);
    expect(shown[0]?.closed).toBe(true);
    await act(async () => expect(await result.current.notify("Done again")).toBe(false));
  });

  it("listens to the page only while something is shown", async () => {
    setState("hidden");
    const { result } = start();
    const add = vi.spyOn(window, "addEventListener");
    const remove = vi.spyOn(window, "removeEventListener");
    await act(async () => void (await result.current.notify("One")));
    await act(async () => void (await result.current.notify("Two")));
    expect(add.mock.calls.filter(([type]) => type === "focus")).toHaveLength(1);
    act(() => shown[0]?.close());
    expect(remove).not.toHaveBeenCalled();
    act(() => result.current.clear());
    expect(remove.mock.calls.filter(([type]) => type === "focus")).toHaveLength(1);
  });

  it("forgets one that somebody has closed in the system, and leaves its follower alone", async () => {
    setFocus(false);
    const { result } = start();
    await act(async () => void (await result.current.notify("One", { tag: "job" })));
    await act(async () => void (await result.current.notify("Two", { tag: "job" })));
    const [one, two] = shown;
    const removed = vi.spyOn(document, "removeEventListener");
    // The system tells late that the first one has gone.
    one?.onclose?.();
    expect(removed).not.toHaveBeenCalledWith("visibilitychange", expect.anything());
    two?.onclose?.();
    expect(removed).toHaveBeenCalledWith("visibilitychange", expect.anything());
    const close = vi.spyOn(two as FakeNotification, "close");
    act(() => result.current.clear());
    expect(close).not.toHaveBeenCalled();
  });

  it("takes back what the worker is still about to show, and leaves the others", async () => {
    broken = true;
    const worker = makeWorker();
    worker.registration.getNotifications = async (filter?: { tag?: string }) =>
      shown.filter(({ tag }) => tag === filter?.tag);
    setWorker(worker);
    setState("hidden");
    const { result } = start();
    await act(async () => {
      const both = [
        result.current.notify("One", { tag: "job" }),
        result.current.notify("Two", { tag: "other" }),
      ];
      // Read on another device in the meantime.
      result.current.clear("job");
      expect(await Promise.all(both)).toEqual([false, true]);
    });
    const left = new Set(shown.filter(({ closed }) => !closed));
    expect([...left].map(({ title }) => title)).toEqual(["Two"]);
  });

  it("takes back by its tag, or all, what the worker has shown or is about to", async () => {
    broken = true;
    const worker = makeWorker();
    setWorker(worker);
    setState("hidden");
    const { result } = start();
    await act(async () => void (await result.current.notify("One", { tag: "job" })));
    act(() => result.current.clear("other"));
    expect(shown.at(-1)?.closed).toBe(false);
    act(() => result.current.clear("job"));
    expect(shown.at(-1)?.closed).toBe(true);
    await act(async () => {
      const two = result.current.notify("Two");
      result.current.clear();
      expect(await two).toBe(false);
    });
  });

  it("hands on the picture, and asks for silence only when it is told to", async () => {
    setState("hidden");
    const { result } = start();
    await act(async () => void (await result.current.notify("One")));
    await act(async () => void (await result.current.notify("Two", { silent: true, icon: "/a" })));
    expect(shown.map(({ options: { silent, icon } }) => [silent, icon])).toEqual([
      [undefined, undefined],
      [true, "/a"],
    ]);
  });

  it("keeps notify and clear through a change of the options", () => {
    const { result, rerender } = start();
    const { notify, clear } = result.current;
    rerender({ onlyAway: false });
    expect(result.current.notify).toBe(notify);
    expect(result.current.clear).toBe(clear);
  });

  it("gives its functions on a server", () => {
    expect(renderToString(<Probe />)).toContain("functionfunction");
  });
});
