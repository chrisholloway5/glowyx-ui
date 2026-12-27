import { renderHook } from "@testing-library/react";
import { createElement, StrictMode, useEffect } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { type UseSendOnLeaveOptions, useSendOnLeave } from "./use-send-on-leave.js";

type Body = BodyInit | object | null;

const fetch = vi.fn<(url: string, init: RequestInit) => Promise<Response>>();
const beacon = vi.fn<(url: string, body?: BodyInit) => boolean>();

beforeEach(() => {
  fetch.mockReset().mockResolvedValue(new Response(null));
  beacon.mockReset().mockReturnValue(true);
  vi.stubGlobal("fetch", fetch);
  navigator.sendBeacon = beacon;
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

function hooked(getBody: () => Body, options?: UseSendOnLeaveOptions) {
  return renderHook((props: { url: string }) => useSendOnLeave(props.url, getBody, options), {
    initialProps: { url: "/last" },
    wrapper: StrictMode,
  });
}

function hide() {
  const state = vi.spyOn(document, "visibilityState", "get").mockReturnValue("hidden");
  document.dispatchEvent(new Event("visibilitychange"));
  state.mockRestore();
}
const leave = () => window.dispatchEvent(new Event("pagehide"));
const sent = (at = 0) => fetch.mock.calls[at]?.[1] as RequestInit;
const type = (at = 0) => new Headers(sent(at).headers).get("content-type");
const tick = () => new Promise((next) => setTimeout(next, 0));

const serverBody = vi.fn(() => "x");

function OnServer() {
  useSendOnLeave("/last", serverBody);
  return createElement("p");
}

describe("useSendOnLeave", () => {
  it("sends once when hidden and then left", () => {
    hooked(() => ({ words: "bye" }));
    document.dispatchEvent(new Event("visibilitychange"));
    expect(fetch).not.toHaveBeenCalled();
    hide();
    leave();
    hide();
    expect(fetch).toHaveBeenCalledTimes(1);
    expect(fetch.mock.calls[0]?.[0]).toBe("/last");
    expect(sent()).toMatchObject({ method: "POST", keepalive: true, body: '{"words":"bye"}' });
    expect(type()).toBe("application/json");
  });

  it("sends as soon as the page is hidden", () => {
    hooked(() => "x");
    hide();
    expect(fetch).toHaveBeenCalledTimes(1);
  });

  it("sends nothing for null or when switched off, and hears nothing once it has gone", () => {
    hooked(() => null);
    leave();
    hooked(() => "x", { enabled: false });
    leave();
    const hook = hooked(() => "y");
    hook.unmount();
    leave();
    expect(fetch).not.toHaveBeenCalled();
  });

  it("sends again when the words or the address have changed", () => {
    let words = "one";
    const hook = hooked(() => words);
    expect(hook.result.current.sendNow()).toBe(true);
    expect(hook.result.current.sendNow()).toBe(false);
    words = "two";
    leave();
    hook.rerender({ url: "/other" });
    leave();
    expect(fetch).toHaveBeenCalledTimes(3);
    expect(type()).toBeNull();
  });

  it("tells the bodies of each kind apart, and keeps a header of one's own", () => {
    const blob = new Blob(["ab"]);
    const bytes = new Uint8Array([1, 2]);
    const form = (value: string) => {
      const data = new FormData();
      data.set("a", value);
      data.set("f", new File(["x"], "x.txt", { lastModified: 1 }));
      return data;
    };
    let body: Body = blob;
    const hook = hooked(() => body, { headers: { "content-type": "text/own" } });
    const { sendNow } = hook.result.current;
    for (const next of [
      blob,
      bytes,
      bytes.buffer,
      new URLSearchParams("a=1"),
      form("1"),
      { a: 1 },
    ]) {
      body = next;
      expect(sendNow()).toBe(true);
      expect(sendNow()).toBe(false);
      expect(fetch.mock.lastCall?.[1].body).toBe(
        Object.getPrototypeOf(next) === Object.prototype ? '{"a":1}' : next,
      );
    }
    body = form("2");
    expect(sendNow()).toBe(true);
    // Another file alone is another body.
    const other = form("2");
    other.set("f", new File(["xy"], "x.txt", { lastModified: 1 }));
    body = other;
    expect(sendNow()).toBe(true);
    expect(type(5)).toBe("text/own");
  });

  it("refuses over 64 KB and says why", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    let body: Body = "é".repeat(32 * 1024);
    const onSent = vi.fn();
    const hook = hooked(() => body, { onSent });
    expect(hook.result.current.sendNow()).toBe(true);
    body = "é".repeat(32 * 1024 + 1);
    expect(hook.result.current.sendNow()).toBe(false);
    const data = new FormData();
    data.set("f", new File([new Uint8Array(70_000)], "big"));
    body = data;
    expect(hook.result.current.sendNow()).toBe(false);
    const long = new FormData();
    long.set("a", "x".repeat(70_000));
    body = long;
    expect(hook.result.current.sendNow()).toBe(false);
    expect(fetch).toHaveBeenCalledTimes(1);
    expect(warn.mock.calls[0]?.[0]).toContain("at most 65536 bytes");
    // The app hears of it too, for nobody reads the console of a visitor.
    expect(onSent.mock.calls).toEqual([[false], [false], [false]]);
  });

  it("tells how it went, and sends a failed one again", async () => {
    const onSent = vi.fn();
    const hook = hooked(() => "x", { onSent });
    fetch.mockRejectedValueOnce(new TypeError("offline"));
    hook.result.current.sendNow();
    await tick();
    fetch.mockResolvedValueOnce(new Response(null, { status: 500 }));
    expect(hook.result.current.sendNow()).toBe(true);
    await tick();
    expect(hook.result.current.sendNow()).toBe(true);
    await tick();
    expect(onSent.mock.calls).toEqual([[false], [false], [true]]);
    expect(hook.result.current.sendNow()).toBe(false);
  });

  it("doesn't let an old failure open the way for the body after it, nor speak after unmount", async () => {
    const onSent = vi.fn();
    let words = "one";
    let fail!: (error: unknown) => void;
    fetch.mockReturnValueOnce(
      new Promise((_, reject) => {
        fail = reject;
      }),
    );
    const hook = hooked(() => words, { onSent });
    hook.result.current.sendNow();
    words = "two";
    hook.result.current.sendNow();
    fail(new Error("late"));
    await tick();
    expect(hook.result.current.sendNow()).toBe(false);
    onSent.mockClear();
    words = "three";
    hook.result.current.sendNow();
    hook.unmount();
    await tick();
    expect(onSent).not.toHaveBeenCalled();
  });

  it("falls back to a beacon where fetch can't outlive the page", () => {
    vi.stubGlobal("Request", class {});
    const onSent = vi.fn();
    let body: Body = { a: 1 };
    const hook = hooked(() => body, { onSent });
    expect(hook.result.current.sendNow()).toBe(true);
    expect(fetch).not.toHaveBeenCalled();
    expect(beacon.mock.calls[0]?.[1]).toMatchObject({ type: "application/json" });
    body = "words";
    beacon.mockReturnValueOnce(false);
    expect(hook.result.current.sendNow()).toBe(false);
    expect(beacon.mock.calls[1]?.[1]).toBe("words");
    expect(onSent.mock.calls).toEqual([[true], [false]]);
  });

  it("still sends by hand from a clean-up, which runs after its own", () => {
    const hook = renderHook(() => {
      const { sendNow } = useSendOnLeave("/last", () => "left");
      useEffect(() => () => void sendNow(), [sendNow]);
    });
    hook.unmount();
    expect(fetch).toHaveBeenCalledTimes(1);
  });

  it("reports what getBody throws", () => {
    const reported = vi.fn();
    vi.stubGlobal("reportError", reported);
    const hook = hooked(() => {
      throw new Error("mine");
    });
    expect(hook.result.current.sendNow()).toBe(false);
    expect(reported).toHaveBeenCalled();
  });

  it("does nothing on a server", () => {
    renderToString(createElement(OnServer));
    expect(serverBody).not.toHaveBeenCalled();
  });
});
