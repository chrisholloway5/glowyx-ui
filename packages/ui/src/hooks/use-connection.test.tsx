import { act, renderHook } from "@testing-library/react";
import { createElement, StrictMode } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { type UseConnectionOptions, useConnection } from "./use-connection.js";

let onLine = true;
let visibility: DocumentVisibilityState = "visible";
const START = 1_800_000_000_000;

beforeEach(() => {
  onLine = true;
  visibility = "visible";
  vi.useFakeTimers({ now: START });
  vi.spyOn(navigator, "onLine", "get").mockImplementation(() => onLine);
  vi.spyOn(document, "visibilityState", "get").mockImplementation(() => visibility);
  vi.spyOn(Math, "random").mockReturnValue(0);
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

const flush = (ms = 0) => act(() => vi.advanceTimersByTimeAsync(ms));
function browserSays(online: boolean) {
  onLine = online;
  return act(async () => {
    window.dispatchEvent(new Event(online ? "online" : "offline"));
  });
}
function show(state: DocumentVisibilityState) {
  visibility = state;
  return act(async () => {
    document.dispatchEvent(new Event("visibilitychange"));
  });
}

/** A ping that says what it is told to, or nothing until then. */
function setup(options: Omit<UseConnectionOptions, "ping"> = {}, answer: boolean | "none" = true) {
  const server = { answer };
  const ping = vi.fn(() =>
    server.answer === "none" ? new Promise<boolean>(() => {}) : Promise.resolve(server.answer),
  );
  const hook = renderHook((props: UseConnectionOptions) => useConnection(props), {
    initialProps: { ping, ...options },
    wrapper: StrictMode,
  });
  return { ...hook, server, ping, now: () => hook.result.current };
}

const Status = () => createElement("p", null, useConnection({ ping: "/health" }).status);

describe("useConnection", () => {
  it("is online on a server and at first, and asks nothing", async () => {
    onLine = false;
    expect(renderToString(createElement(Status))).toBe("<p>online</p>");
    onLine = true;
    const { now, ping } = setup();
    await flush(60_000);
    expect(now()).toMatchObject({ status: "online", since: null, retryAt: null });
    expect(ping).not.toHaveBeenCalled();
  });

  it("knows at once when the page opens without a connection", () => {
    onLine = false;
    expect(setup().now()).toMatchObject({ status: "offline", since: START });
  });

  it("believes the browser when it says that the connection is gone", async () => {
    const { now, ping } = setup();
    await flush(1000);
    await browserSays(false);
    expect(now()).toMatchObject({ status: "offline", since: START + 1000, retryAt: null });
    // Without a network a try would only cost battery.
    await flush(60_000);
    expect(ping).not.toHaveBeenCalled();
  });

  it("asks when the browser says that it is back, and stays offline without an answer", async () => {
    const { now, server, ping } = setup({}, "none");
    await browserSays(false);
    await browserSays(true);
    expect(now().status).toBe("checking");
    await flush(7999);
    expect(now().status).toBe("checking");
    await flush(1);
    expect(now()).toMatchObject({ status: "offline", retryAt: START + 8000 + 2000 });
    server.answer = true;
    await flush(2000);
    expect(ping).toHaveBeenCalledTimes(2);
    expect(now()).toMatchObject({ status: "online", since: START + 10_000, retryAt: null });
  });

  it("is online right away without a ping", async () => {
    const { result } = renderHook(() => useConnection());
    await browserSays(false);
    expect(result.current.status).toBe("offline");
    await browserSays(true);
    expect(result.current.status).toBe("online");
    act(() => result.current.report(false));
    expect(result.current.status).toBe("online");
  });

  it("tries again at the given times, the last one repeating, and says when", async () => {
    const { now, ping } = setup({ interval: [100, 300] }, false);
    await act(async () => now().report(false));
    await flush();
    const times = [];
    for (let i = 0; i < 4; i += 1) {
      times.push((now().retryAt ?? 0) - Date.now());
      expect(now().status).toBe("offline");
      await flush(times[i]);
    }
    expect(times).toEqual([100, 300, 300, 300]);
    expect(ping).toHaveBeenCalledTimes(5);
  });

  it("adds up to a fifth of chance to each wait", async () => {
    vi.mocked(Math.random).mockReturnValue(1);
    const { now } = setup({ interval: [1000] }, false);
    await act(async () => now().report(false));
    await flush();
    expect(now().retryAt).toBe(START + 1200);
  });

  it("doesn't try in a hidden tab, and tries when people come back", async () => {
    const { now, ping } = setup({ interval: [1000] }, false);
    await act(async () => now().report(false));
    await flush();
    expect(ping).toHaveBeenCalledTimes(1);
    await show("hidden");
    expect(now()).toMatchObject({ status: "offline", retryAt: null });
    await flush(60_000);
    expect(ping).toHaveBeenCalledTimes(1);
    await show("visible");
    await flush();
    expect(ping).toHaveBeenCalledTimes(2);
    expect(now().retryAt).toBe(Date.now() + 1000);
  });

  it("doesn't try either when people come back while the browser says there is no network", async () => {
    const { ping } = setup();
    await browserSays(false);
    await show("hidden");
    await show("visible");
    await flush(60_000);
    expect(ping).not.toHaveBeenCalled();
  });

  it("takes a failed request as a reason to look, not as an outage", async () => {
    const { now, ping } = setup();
    act(() => now().report(false));
    expect(now().status).toBe("checking");
    // More requests fail in the meantime.
    act(() => now().report(false));
    await flush();
    expect(ping).toHaveBeenCalledTimes(1);
    expect(now().status).toBe("online");
  });

  it("is online as soon as a request comes through", async () => {
    const { now, ping } = setup({}, "none");
    act(() => now().report(false));
    act(() => now().report(true));
    expect(now().status).toBe("online");
    // The ping that was given up says nothing any more.
    await flush(20_000);
    expect(now().status).toBe("online");
    expect(ping).toHaveBeenCalledTimes(1);
  });

  it("checks at once when asked, and says how it went", async () => {
    const { now, server, ping } = setup({}, false);
    await act(async () => now().report(false));
    await flush();
    server.answer = true;
    let answer: Promise<boolean> | undefined;
    act(() => {
      answer = now().check();
      // Twice in a row asks once.
      void now().check();
    });
    expect(now()).toMatchObject({ status: "checking", retryAt: null });
    await flush();
    expect(await answer).toBe(true);
    expect(now().status).toBe("online");
    expect(ping).toHaveBeenCalledTimes(2);
    await flush(60_000);
    expect(ping).toHaveBeenCalledTimes(2);
  });

  it("asks an address without cookies or a cache, and takes any answer", async () => {
    const answers = [
      { type: "basic", status: 404 },
      { type: "opaqueredirect", status: 0 },
    ];
    const fetcher = vi.fn(async (_url: string, _init: RequestInit) => answers.shift());
    vi.stubGlobal("fetch", fetcher);
    const { result } = renderHook(() => useConnection({ ping: "/health", interval: [1000] }));
    expect(await act(() => result.current.check())).toBe(true);
    expect(fetcher.mock.calls[0]).toMatchObject([
      "/health",
      { cache: "no-store", credentials: "omit", redirect: "manual" },
    ]);
    // jsdom's page has no encryption, so this may be a hotel's sign-in page.
    expect(await act(() => result.current.check())).toBe(false);
    // An error of the network itself.
    fetcher.mockRejectedValue(new TypeError("Failed to fetch"));
    expect(await act(() => result.current.check())).toBe(false);
  });

  it("asks a server elsewhere without wanting to read the answer", async () => {
    const fetcher = vi.fn(async (_url: string, _init: RequestInit) => ({ type: "opaque" }));
    vi.stubGlobal("fetch", fetcher);
    const { result } = renderHook(() => useConnection({ ping: "https://api.example.com/up" }));
    expect(await act(() => result.current.check())).toBe(true);
    expect(fetcher.mock.calls[0]?.[1]).toMatchObject({ mode: "no-cors" });
    expect(fetcher.mock.calls[0]?.[1]).not.toHaveProperty("redirect");
  });

  it("takes a ping that throws as a no", async () => {
    const { result } = renderHook(() =>
      useConnection({
        ping: () => {
          throw new Error("no");
        },
      }),
    );
    expect(await act(() => result.current.check())).toBe(false);
    expect(result.current.status).toBe("offline");
  });

  it("stops when it is turned off or goes away", async () => {
    const { now, rerender, unmount, ping } = setup({ interval: [1000] }, false);
    await act(async () => now().report(false));
    await flush();
    rerender({ ping, enabled: false });
    expect(now()).toMatchObject({ status: "online", retryAt: null });
    act(() => now().report(false));
    await browserSays(false);
    expect(now().status).toBe("online");
    rerender({ ping, enabled: true });
    expect(now().status).toBe("offline");
    unmount();
    onLine = true;
    window.dispatchEvent(new Event("online"));
    await vi.advanceTimersByTimeAsync(60_000);
    expect(ping).toHaveBeenCalledTimes(1);
    expect(vi.getTimerCount()).toBe(0);
  });

  it("keeps check and report the same", async () => {
    const { now } = setup();
    const { check, report } = now();
    await browserSays(false);
    expect(now().check).toBe(check);
    expect(now().report).toBe(report);
  });
});
