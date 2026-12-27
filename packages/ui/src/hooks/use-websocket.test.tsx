import { act, renderHook } from "@testing-library/react";
import { StrictMode, useLayoutEffect } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { type SocketAddress, type UseWebSocketOptions, useWebSocket } from "./use-websocket.js";

const START = 1_800_000_000_000;

/** Stands in for the browser's WebSocket, and keeps each one that was made. */
class FakeSocket {
  static made: FakeSocket[] = [];
  readyState = 0;
  onopen: ((event: Event) => void) | null = null;
  onmessage: ((event: MessageEvent) => void) | null = null;
  onclose: ((event: CloseEvent) => void) | null = null;
  sent: unknown[] = [];

  constructor(
    readonly url: string,
    readonly protocols?: string | string[],
  ) {
    FakeSocket.made.push(this);
  }

  send(data: unknown) {
    this.sent.push(data);
  }

  /** As in a browser, the end is told later, and here only when a test says so. */
  close() {
    this.readyState = 2;
  }

  open() {
    this.readyState = 1;
    act(() => this.onopen?.(new Event("open")));
  }

  say(data: unknown) {
    act(() => this.onmessage?.(new MessageEvent("message", { data })));
  }

  cut(code = 1006) {
    this.readyState = 3;
    act(() => this.onclose?.(new CloseEvent("close", { code })));
  }
}

const made = () => FakeSocket.made;
const last = () => FakeSocket.made.at(-1) as FakeSocket;
/** Those that nobody has closed. */
const alive = () => made().filter(({ readyState }) => readyState < 2);

const pass = (ms: number) => act(() => vi.advanceTimersByTimeAsync(ms));
/** An address is waited for, also a plain one. */
const settle = () => pass(0);

const steady = { delay: 1000, jitter: 0 };

interface Props extends Partial<UseWebSocketOptions> {
  address: SocketAddress;
}

async function start({ address, ...options }: Props) {
  const hook = renderHook(
    ({ address, ...options }: Props) => useWebSocket(address, { onMessage: () => {}, ...options }),
    { initialProps: { address, ...options }, wrapper: StrictMode },
  );
  await settle();
  return hook;
}

const setVisible = (state: "visible" | "hidden") => {
  vi.spyOn(document, "visibilityState", "get").mockReturnValue(state);
  act(() => void document.dispatchEvent(new Event("visibilitychange")));
};

beforeEach(() => {
  FakeSocket.made = [];
  vi.useFakeTimers({ now: START });
  vi.stubGlobal("WebSocket", FakeSocket);
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

function Probe() {
  return <p>{useWebSocket("wss://a", { onMessage: () => {} }).status}</p>;
}

describe("useWebSocket", () => {
  it("is idle on a server and makes no socket", () => {
    expect(renderToString(<Probe />)).toBe("<p>idle</p>");
    expect(made()).toHaveLength(0);
  });

  it("opens one socket, also in StrictMode, and hands on what comes", async () => {
    const onMessage = vi.fn();
    const { result } = await start({ address: "wss://a", protocols: ["v2"], onMessage });
    expect(made()).toHaveLength(1);
    expect(last()).toMatchObject({ url: "wss://a", protocols: ["v2"] });
    expect(result.current.status).toBe("connecting");
    last().open();
    expect(result.current.status).toBe("open");
    last().say("hello");
    expect(onMessage).toHaveBeenCalledExactlyOnceWith("hello", expect.any(MessageEvent));
  });

  it("comes back with pauses that grow, and says when", async () => {
    const onOpen = vi.fn();
    const { result } = await start({ address: "wss://a", retry: steady, onOpen });
    last().open();
    expect(onOpen).toHaveBeenLastCalledWith(expect.any(Event), false);
    last().cut();
    expect(result.current).toMatchObject({ status: "waiting", retryAt: START + 1000 });
    await pass(999);
    expect(made()).toHaveLength(1);
    await pass(1);
    expect(made()).toHaveLength(2);
    expect(result.current).toMatchObject({ status: "reconnecting", retryAt: null });
    last().cut();
    await pass(1999);
    expect(made()).toHaveLength(2);
    await pass(1);
    expect(made()).toHaveLength(3);
    last().open();
    expect(onOpen).toHaveBeenLastCalledWith(expect.any(Event), true);
  });

  it("begins with the shortest pause again only when the connection has held", async () => {
    await start({ address: "wss://a", retry: steady });
    last().cut();
    await pass(1000);
    last().open();
    await pass(5000);
    last().cut();
    await pass(1999);
    expect(made()).toHaveLength(2);
    await pass(1);
    last().open();
    await pass(10_000);
    last().cut();
    await pass(1000);
    expect(made()).toHaveLength(4);
  });

  it("stops when the server doesn't want it, until it is asked to try", async () => {
    const { result } = await start({ address: "wss://a", retry: steady });
    for (const code of [4001, 1008]) {
      last().open();
      const count = made().length;
      last().cut(code);
      expect(result.current).toMatchObject({ status: "closed", retryAt: null });
      await pass(60_000);
      expect(made()).toHaveLength(count);
      act(() => result.current.reconnect());
      await settle();
      expect(made()).toHaveLength(count + 1);
    }
  });

  it("asks shouldReconnect", async () => {
    const { result } = await start({
      address: "wss://a",
      retry: steady,
      shouldReconnect: ({ code }) => code === 4001,
    });
    last().cut(4001);
    expect(result.current.status).toBe("waiting");
    await pass(1000);
    last().cut(1006);
    expect(result.current.status).toBe("closed");
  });

  it("gives up after the tries it was given", async () => {
    const { result } = await start({ address: "wss://a", retry: { ...steady, attempts: 2 } });
    last().cut();
    await pass(1000);
    last().cut();
    expect(result.current.status).toBe("closed");
    await pass(60_000);
    expect(made()).toHaveLength(2);
  });

  it("tries at once when the network is back or the tab is shown, but only one at a time", async () => {
    let give = (_: string) => {};
    const address = vi.fn(() => new Promise<string>((done) => (give = done)));
    await start({ address, retry: { delay: 60_000, jitter: 0 } });
    give("wss://a");
    await settle();
    last().cut();
    const asked = address.mock.calls.length;
    act(() => void window.dispatchEvent(new Event("online")));
    setVisible("visible");
    act(() => void window.dispatchEvent(new Event("online")));
    expect(address).toHaveBeenCalledTimes(asked + 1);
    give("wss://a");
    await settle();
    expect(made()).toHaveLength(2);
    last().cut();
    setVisible("hidden");
    await settle();
    expect(address).toHaveBeenCalledTimes(asked + 1);
  });

  it.each([
    ["the network is back", () => window.dispatchEvent(new Event("online"))],
    ["the tab is shown", () => setVisible("visible")],
    ["it is asked to", (reconnect: () => void) => reconnect()],
  ])("tries at once when %s, and not when the tab is hidden", async (_, happen) => {
    const { result } = await start({ address: "wss://a", retry: steady });
    last().cut();
    setVisible("hidden");
    await settle();
    expect(made()).toHaveLength(1);
    act(() => void happen(result.current.reconnect));
    await settle();
    expect(made()).toHaveLength(2);
    expect(vi.getTimerCount()).toBe(0);
  });

  it("begins with the shortest pause again when somebody asks for a try", async () => {
    const { result } = await start({ address: "wss://a", retry: steady });
    last().cut();
    await pass(1000);
    last().cut();
    act(() => result.current.reconnect());
    await settle();
    last().cut();
    expect(result.current.retryAt).toBe(Date.now() + 1000);
  });

  it("stays idle without an address, whatever is asked", async () => {
    const { result } = await start({ address: null });
    act(() => {
      result.current.reconnect();
      result.current.close();
      window.dispatchEvent(new Event("pagehide"));
      window.dispatchEvent(new Event("pageshow"));
    });
    await settle();
    expect(result.current.status).toBe("idle");
    expect(made()).toHaveLength(0);
  });

  it("sends nothing into a line that is ending, nor before it is open without a queue", async () => {
    const { result } = await start({ address: "wss://a" });
    expect(result.current.send("early")).toBe(false);
    last().open();
    // The server has said goodbye, and the browser hasn't told yet.
    last().readyState = 2;
    expect(result.current.send("late")).toBe(false);
    expect(last().sent).toEqual([]);
  });

  it("asks for a sign of life after each silence, and leaves a dead socket at once", async () => {
    const heartbeat = { message: "ping", every: 1000, timeout: 500 };
    const { result } = await start({ address: "wss://a", retry: steady, heartbeat });
    const first = last();
    first.open();
    await pass(900);
    // Anything that comes is a sign of life.
    first.say("news");
    await pass(900);
    expect(first.sent).toEqual([]);
    await pass(100);
    expect(first.sent).toEqual(["ping"]);
    first.say("pong");
    await pass(1000);
    expect(first.sent).toEqual(["ping", "ping"]);
    await pass(499);
    expect(result.current.status).toBe("open");
    await pass(1);
    // The browser hasn't told of an end, and may not for minutes.
    expect(result.current.status).toBe("waiting");
    expect(alive()).toHaveLength(0);
    await pass(1000);
    expect(made()).toHaveLength(2);
  });

  it("doesn't hear the old socket after a new address", async () => {
    const onMessage = vi.fn();
    const onClose = vi.fn();
    const { result, rerender } = await start({ address: "wss://a", onMessage, onClose });
    const old = last();
    old.open();
    rerender({ address: "wss://b", onMessage, onClose });
    await settle();
    expect(alive().map(({ url }) => url)).toEqual(["wss://b"]);
    old.say("late");
    old.cut();
    expect(onMessage).not.toHaveBeenCalled();
    expect(onClose).not.toHaveBeenCalled();
    expect(result.current.status).toBe("connecting");

    rerender({ address: null, onMessage, onClose });
    await settle();
    expect(alive()).toHaveLength(0);
    expect(result.current.status).toBe("idle");
  });

  it("asks a function for each try, and an answer that fails is a try", async () => {
    let count = 0;
    const address = vi.fn(async () => {
      count += 1;
      if (count === 3) throw new Error("no token");
      return `wss://a?token=${count}`;
    });
    const { result, rerender } = await start({ address, retry: steady });
    const { url } = last();
    // Written anew in each render, and still the same connection.
    rerender({ address: async () => "wss://other", retry: steady });
    rerender({ address, retry: steady });
    await settle();
    expect(made()).toHaveLength(1);
    expect(url).toBe("wss://a?token=2");
    last().cut();
    await pass(1000);
    expect(made()).toHaveLength(1);
    expect(result.current.status).toBe("waiting");
    await pass(2000);
    expect(last().url).toBe("wss://a?token=4");
  });

  it("drops an address that comes too late", async () => {
    let give = (_: string) => {};
    const address = () => new Promise<string>((done) => (give = done));
    const { unmount } = await start({ address });
    unmount();
    give("wss://a");
    await settle();
    expect(made()).toHaveLength(0);
  });

  it("plans nothing for an address that fails too late, nor for a socket that opens too late", async () => {
    let refuse = () => {};
    const address = () => new Promise<string>((_, no) => (refuse = () => no(new Error("late"))));
    const { rerender, result } = await start({ address });
    rerender({ address: "wss://b" });
    refuse();
    await settle();
    expect(vi.getTimerCount()).toBe(0);
    const old = last();
    rerender({ address: "wss://c" });
    await settle();
    old.open();
    expect(result.current.status).toBe("connecting");
  });

  it("asks for a sign of life also where nothing has ever come", async () => {
    await start({ address: "wss://a", heartbeat: { message: "ping", every: 1000, timeout: 500 } });
    last().open();
    await pass(1000);
    expect(last().sent).toEqual(["ping"]);
  });

  it("keeps as many messages as it may until it is open, and none for another address", async () => {
    const { result, rerender } = await start({ address: "wss://a", queue: 2 });
    const { send } = result.current;
    expect([send("1"), send("2"), send("3")]).toEqual([true, true, false]);
    last().open();
    expect(last().sent).toEqual(["1", "2"]);
    expect(send("4")).toBe(true);
    expect(last().sent).toEqual(["1", "2", "4"]);
    last().cut();
    expect(send("for a")).toBe(true);
    rerender({ address: "wss://b", queue: 2 });
    await settle();
    last().open();
    expect(last().sent).toEqual([]);
  });

  it("sends nothing without an address or after close", async () => {
    const { result, rerender } = await start({ address: null, queue: 5 });
    expect(result.current.send("a")).toBe(false);
    rerender({ address: "wss://a", queue: 5 });
    await settle();
    last().open();
    act(() => result.current.close());
    expect(result.current.status).toBe("closed");
    expect(result.current.send("a")).toBe(false);
  });

  it("stays closed until reconnect, whatever happens", async () => {
    const { result } = await start({ address: "wss://a", retry: steady });
    last().cut();
    act(() => result.current.close());
    act(() => void window.dispatchEvent(new Event("online")));
    act(() => void window.dispatchEvent(new Event("pagehide")));
    act(() => void window.dispatchEvent(new Event("pageshow")));
    await pass(60_000);
    expect(made()).toHaveLength(1);
    act(() => result.current.reconnect());
    await settle();
    last().open();
    expect(result.current.status).toBe("open");
  });

  it("lets go when the page is put away, and comes back with it", async () => {
    const onOpen = vi.fn();
    const { result } = await start({ address: "wss://a", onOpen });
    last().open();
    act(() => void window.dispatchEvent(new Event("pagehide")));
    expect(alive()).toHaveLength(0);
    await pass(60_000);
    expect(made()).toHaveLength(1);
    act(() => void window.dispatchEvent(new Event("pageshow")));
    await settle();
    last().open();
    expect(result.current.status).toBe("open");
    expect(onOpen).toHaveBeenLastCalledWith(expect.any(Event), true);
  });

  it("says of the first try that it connects, and of each later one that it comes back", async () => {
    const { result, rerender } = await start({ address: "wss://a", retry: steady });
    expect(result.current.status).toBe("connecting");
    last().cut();
    await pass(1000);
    expect(result.current.status).toBe("reconnecting");
    last().open();
    act(() => result.current.close());
    act(() => result.current.reconnect());
    expect(result.current.status).toBe("reconnecting");
    // Asked once more, it doesn't begin anew.
    await settle();
    const count = made().length;
    act(() => result.current.reconnect());
    await settle();
    expect(made()).toHaveLength(count);
    rerender({ address: "wss://b", retry: steady });
    await settle();
    expect(result.current.status).toBe("connecting");
  });

  it("lets onOpen speak first, for a server that wants a name before all else", async () => {
    const onOpen = vi.fn();
    const { result } = await start({ address: "wss://a", queue: 5, onOpen });
    onOpen.mockImplementation(() => {
      result.current.send("I am Ada");
      throw new Error("ours");
    });
    result.current.send("kept");
    expect(() => last().open()).toThrow("ours");
    expect(last().sent).toEqual(["I am Ada", "kept"]);
  });

  it("goes by the code when shouldReconnect throws", async () => {
    const shouldReconnect = () => {
      throw new Error("ours");
    };
    const { result } = await start({ address: "wss://a", retry: steady, shouldReconnect });
    last().open();
    expect(() => last().cut()).toThrow("ours");
    await settle();
    expect(result.current.status).toBe("waiting");
  });

  it("says what is wrong with an address that no try can mend", async () => {
    const report = vi.fn();
    vi.stubGlobal("reportError", report);
    const error = new SyntaxError("not an address");
    const { result } = await start({
      address: "wss//a",
      create: () => {
        throw error;
      },
    });
    expect(result.current.status).toBe("closed");
    expect(report.mock.calls).toEqual([[error]]);
    expect(vi.getTimerCount()).toBe(0);
  });

  it("asks once for an address when a kept page is seen again", async () => {
    const address = vi.fn(async () => "wss://a");
    await start({ address });
    last().open();
    act(() => void window.dispatchEvent(new Event("pagehide")));
    address.mockClear();
    setVisible("visible");
    act(() => void window.dispatchEvent(new Event("pageshow")));
    await settle();
    expect(address).toHaveBeenCalledTimes(1);
  });

  it("hears nothing of the old address in the moment of the change", async () => {
    const heard: string[] = [];
    let old: FakeSocket | undefined;
    const { rerender } = renderHook(
      ({ room }: { room: string }) => {
        useWebSocket(`wss://${room}`, { onMessage: (data) => heard.push(`${room}: ${data}`) });
        // Before the browser has drawn the new room, and before the effects that come after that.
        useLayoutEffect(() => {
          if (room === "b") old?.onmessage?.(new MessageEvent("message", { data: "for a" }));
        }, [room]);
      },
      { initialProps: { room: "a" } },
    );
    await settle();
    old = last();
    old.open();
    rerender({ room: "b" });
    expect(heard).toEqual([]);
  });

  it("tries again also when onClose throws", async () => {
    const onClose = () => {
      throw new Error("ours");
    };
    await start({ address: "wss://a", retry: steady, onClose });
    expect(() => last().cut()).toThrow("ours");
    await pass(1000);
    expect(made()).toHaveLength(2);
  });

  it("makes the socket with create", async () => {
    const create = (address: string) => new FakeSocket(`${address}/mine`) as unknown as WebSocket;
    await start({ address: "wss://a", create });
    expect(made().map(({ url }) => url)).toEqual(["wss://a/mine"]);
  });

  it("leaves nothing behind, and keeps its functions", async () => {
    const heartbeat = { message: "ping", every: 1000, timeout: 500 };
    const { result, rerender, unmount } = await start({ address: "wss://a", heartbeat });
    const { send, reconnect, close } = result.current;
    rerender({ address: "wss://a", heartbeat, onMessage: () => {} });
    expect(result.current).toMatchObject({ send, reconnect, close });
    expect(made()).toHaveLength(1);
    last().open();
    unmount();
    expect(alive()).toHaveLength(0);
    expect(vi.getTimerCount()).toBe(0);
    act(() => void window.dispatchEvent(new Event("online")));
    await settle();
    expect(made()).toHaveLength(1);
  });
});
