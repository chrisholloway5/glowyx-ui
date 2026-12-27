import { act, renderHook } from "@testing-library/react";
import { StrictMode } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { type UseAppUpdateOptions, useAppUpdate } from "./use-app-update.js";

class Worker extends EventTarget {
  state = "installing";
  postMessage = vi.fn();
  become(state: string) {
    this.state = state;
    this.dispatchEvent(new Event("statechange"));
  }
}

class Registration extends EventTarget {
  installing: Worker | null = null;
  waiting: Worker | null = null;
  update = vi.fn(async () => {});
  /** The browser has found a new file. */
  find() {
    this.installing = new Worker();
    this.dispatchEvent(new Event("updatefound"));
    return this.installing;
  }
  /** It has been loaded and waits. */
  install(worker = this.installing) {
    this.installing = null;
    this.waiting = worker;
    worker?.become("installed");
  }
}

class Container extends EventTarget {
  controller: object | null = {};
  registration = new Registration();
  ready = Promise.resolve(this.registration);
}

let container: Container;
const reload = vi.fn();

const put = (target: object, name: string, value: unknown) =>
  Object.defineProperty(target, name, { configurable: true, writable: true, value });

function show(state: "visible" | "hidden") {
  put(document, "visibilityState", state);
  put(document, "hidden", state === "hidden");
  document.dispatchEvent(new Event("visibilitychange"));
}

async function setUp(options: UseAppUpdateOptions = {}, wrapper?: typeof StrictMode) {
  const page = renderHook((props: UseAppUpdateOptions) => useAppUpdate(props), {
    initialProps: options,
    ...(wrapper && { wrapper }),
  });
  await act(async () => {});
  return page;
}

function Status() {
  return <p>{useAppUpdate().status}</p>;
}

beforeEach(() => {
  vi.useFakeTimers();
  container = new Container();
  put(navigator, "serviceWorker", container);
  vi.stubGlobal("location", { reload });
  reload.mockReset();
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  show("visible");
});

describe("useAppUpdate", () => {
  it("says that a new version waits, also one that waited before", async () => {
    const { registration } = container;
    const { result } = await setUp();
    expect(result.current.status).toBe("none");
    await act(async () => void registration.find());
    expect(result.current.status).toBe("none");
    await act(async () => registration.install());
    expect(result.current.status).toBe("ready");
    expect((await setUp()).result.current.status).toBe("ready");
  });

  it("follows one that was being loaded when it came", async () => {
    const { registration } = container;
    registration.find();
    const { result } = await setUp();
    await act(async () => registration.install());
    expect(result.current.status).toBe("ready");
  });

  it("takes the first visit for no update, nor a version that failed", async () => {
    container.controller = null;
    const { registration } = container;
    const { result } = await setUp();
    await act(async () => void registration.find());
    await act(async () => registration.install());
    expect(result.current.status).toBe("none");

    container.controller = {};
    registration.waiting = null;
    await act(async () => registration.find().become("redundant"));
    expect(result.current.status).toBe("none");
  });

  it("changes to it when people say so, and loads the page once", async () => {
    const { registration } = container;
    const waiting = new Worker();
    registration.install(waiting);
    const { result } = await setUp();
    act(() => result.current.apply());
    act(() => result.current.apply());
    expect(result.current.status).toBe("applying");
    expect(waiting.postMessage.mock.calls).toEqual([[{ type: "SKIP_WAITING" }]]);
    expect(reload).not.toHaveBeenCalled();
    act(() => void container.dispatchEvent(new Event("controllerchange")));
    expect(reload).toHaveBeenCalledTimes(1);
  });

  it("lets people try again when the worker doesn't answer", async () => {
    container.registration.install(new Worker());
    const { result } = await setUp({ message: "go" });
    act(() => result.current.apply());
    expect(container.registration.waiting?.postMessage).toHaveBeenCalledWith("go");
    act(() => void vi.advanceTimersByTime(5000));
    expect(result.current.status).toBe("ready");
    expect(reload).not.toHaveBeenCalled();
  });

  it("doesn't load the page for a change that another tab began, and says that it is old", async () => {
    container.registration.install(new Worker());
    const { result } = await setUp();
    container.registration.waiting = null;
    act(() => void container.dispatchEvent(new Event("controllerchange")));
    expect(reload).not.toHaveBeenCalled();
    expect(result.current.status).toBe("ready");
    await act(async () => expect(await result.current.check()).toBe(true));
    act(() => result.current.apply());
    expect(result.current.status).toBe("applying");
    expect(reload).toHaveBeenCalledTimes(1);
    // Somebody was asked whether to leave the page, and stayed.
    act(() => void vi.advanceTimersByTime(5000));
    expect(result.current.status).toBe("ready");
  });

  it("takes the first worker that takes the page over for no update", async () => {
    container.controller = null;
    const { result } = await setUp();
    container.controller = {};
    act(() => void container.dispatchEvent(new Event("controllerchange")));
    expect(result.current.status).toBe("none");
    act(() => void container.dispatchEvent(new Event("controllerchange")));
    expect(result.current.status).toBe("ready");
  });

  it("answers a check once the new version has been loaded, and not before", async () => {
    const { registration } = container;
    const { result } = await setUp();
    registration.update.mockImplementation(async () => void registration.find());
    const answer = vi.fn();
    await act(async () => void result.current.check().then(answer));
    expect(answer).not.toHaveBeenCalled();
    await act(async () => registration.install());
    expect(answer).toHaveBeenCalledWith(true);
  });

  it("answers a check with no without a network, and when it goes in the middle", async () => {
    const { registration } = container;
    const { result, unmount } = await setUp();
    registration.update.mockRejectedValueOnce(new TypeError("No network"));
    await act(async () => expect(await result.current.check()).toBe(false));
    registration.find();
    const answer = result.current.check();
    unmount();
    expect(await answer).toBe(false);
  });

  it("looks by itself after the time, but not while the page is hidden", async () => {
    const { update } = container.registration;
    const { rerender } = await setUp({ every: 1000 });
    expect(update).not.toHaveBeenCalled();
    await act(async () => void vi.advanceTimersByTime(1000));
    expect(update).toHaveBeenCalledTimes(1);
    show("hidden");
    await act(async () => void vi.advanceTimersByTime(5000));
    expect(update).toHaveBeenCalledTimes(1);
    await act(async () => show("visible"));
    expect(update).toHaveBeenCalledTimes(2);
    rerender({ every: 0 });
    expect(vi.getTimerCount()).toBe(0);
    show("hidden");
    show("visible");
    await act(async () => void vi.advanceTimersByTime(HOURS));
    expect(update).toHaveBeenCalledTimes(2);
  });

  it("looks once an hour, and not each time that somebody comes back to the tab", async () => {
    const { update } = container.registration;
    await setUp();
    show("hidden");
    await act(async () => show("visible"));
    expect(update).not.toHaveBeenCalled();
    await act(async () => void vi.advanceTimersByTime(3_600_000));
    expect(update).toHaveBeenCalledTimes(1);
    await act(async () => void vi.advanceTimersByTime(3_599_000));
    show("hidden");
    await act(async () => show("visible"));
    expect(update).toHaveBeenCalledTimes(1);
    await act(async () => void vi.advanceTimersByTime(3_600_000));
    expect(update).toHaveBeenCalledTimes(2);
  });

  it("does nothing while it is turned off, nor when nothing waits", async () => {
    const waiting = new Worker();
    container.registration.waiting = waiting;
    const off = await setUp({ enabled: false });
    expect(off.result.current.status).toBe("none");
    act(() => off.result.current.apply());
    expect(waiting.postMessage).not.toHaveBeenCalled();

    container.registration.waiting = null;
    const on = await setUp();
    act(() => on.result.current.apply());
    expect(on.result.current.status).toBe("none");
    expect(reload).not.toHaveBeenCalled();
  });

  it("doesn't ask without end for a time that no timer can wait", async () => {
    await setUp({ every: Number.POSITIVE_INFINITY });
    await act(async () => void vi.advanceTimersByTime(HOURS));
    expect(container.registration.update).not.toHaveBeenCalled();
  });

  it("hears nothing after it has gone, also in StrictMode", async () => {
    const { registration } = container;
    registration.install(new Worker());
    const { result, rerender, unmount } = await setUp({}, StrictMode);
    expect(result.current.status).toBe("ready");
    rerender({ enabled: false });
    expect(result.current.status).toBe("none");
    rerender({});
    await act(async () => {});
    unmount();
    container.dispatchEvent(new Event("controllerchange"));
    show("hidden");
    show("visible");
    vi.advanceTimersByTime(HOURS);
    show("visible");
    expect(reload).not.toHaveBeenCalled();
    expect(registration.update).not.toHaveBeenCalled();
    expect(vi.getTimerCount()).toBe(0);
  });

  it("still loads the page when the notice closes at the press, but not for a change much later", async () => {
    container.registration.install(new Worker());
    const { result, unmount } = await setUp();
    act(() => result.current.apply());
    unmount();
    expect(vi.getTimerCount()).toBe(0);
    container.dispatchEvent(new Event("controllerchange"));
    container.dispatchEvent(new Event("controllerchange"));
    expect(reload).toHaveBeenCalledTimes(1);

    const second = await setUp();
    act(() => second.result.current.apply());
    second.unmount();
    vi.advanceTimersByTime(HOURS);
    container.dispatchEvent(new Event("controllerchange"));
    expect(reload).toHaveBeenCalledTimes(1);
  });

  it("does nothing without service workers, where asking throws, nor on a server", async () => {
    expect(renderToString(<Status />)).toBe("<p>none</p>");
    put(navigator, "serviceWorker", undefined);
    const { result } = await setUp();
    expect(await result.current.check()).toBe(false);
    Object.defineProperty(navigator, "serviceWorker", {
      configurable: true,
      get() {
        throw new DOMException("Sandboxed", "SecurityError");
      },
    });
    expect((await setUp()).result.current.status).toBe("none");
  });
});

const HOURS = 100 * 3_600_000;
