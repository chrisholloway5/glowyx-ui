"use client";

import { useEffect, useInsertionEffect, useState } from "react";
import { backoffDelay, type RetryOptions } from "../lib/retry.js";
import { useStore } from "../lib/use-store.js";
import { useIsomorphicLayoutEffect } from "./use-isomorphic-layout-effect.js";

/**
 * `"idle"` without an address and on a server, `"connecting"` at the first try and `"reconnecting"` at
 * each later one, `"waiting"` in the pause before it, and `"closed"` when no more is tried by itself.
 */
export type SocketStatus = "idle" | "connecting" | "open" | "waiting" | "reconnecting" | "closed";

/** What a socket can send. */
export type SocketData = string | Blob | BufferSource;

export interface UseWebSocketOptions {
  /** Called with what the server sends. It isn't kept as state, or a busy feed would redraw the page all the time. */
  onMessage: (data: unknown, event: MessageEvent) => void;
  /**
   * Called when it is open. `isReturn` is `true` after a cut: something may have been missed, so ask
   * the server for it. What you send here goes before what `queue` has kept.
   */
  onOpen?: ((event: Event, isReturn: boolean) => void) | undefined;
  /** Called when the browser says that the server or the network has ended it. A missing heartbeat doesn't. */
  onClose?: ((event: CloseEvent) => void) | undefined;
  /** The subprotocols to ask for. */
  protocols?: string | string[] | undefined;
  /** The pauses between the tries, which grow. Default from half a second to 30, without an end. */
  retry?: Pick<RetryOptions, "attempts" | "delay" | "factor" | "maxDelay" | "jitter"> | undefined;
  /**
   * Whether to try again after this end. Default: not after the codes 1008 and 4000 to 4999, with
   * which a server says that it doesn't want you.
   */
  shouldReconnect?: ((event: CloseEvent) => boolean) | undefined;
  /**
   * Finds a cut that nobody tells of, as after a laptop slept: sends `message` when nothing has come
   * for `every` milliseconds, and tries anew when nothing comes back within `timeout`.
   */
  heartbeat?: { message: SocketData; every: number; timeout: number } | undefined;
  /** How many messages `send` keeps until it is open. Default `0`. */
  queue?: number | undefined;
  /**
   * Makes the socket: for a test, for one of another kind, or to set its `binaryType`. Default
   * `new WebSocket(address, protocols)`.
   */
  create?: ((address: string) => WebSocket) | undefined;
}

export interface UseWebSocketReturn {
  status: SocketStatus;
  /** When the next try begins, as `Date.now()` counts, or `null`. */
  retryAt: number | null;
  /**
   * Sends, or keeps it for later as `queue` allows. `false` when it did neither. `true` doesn't mean
   * that it has arrived.
   */
  send: (data: SocketData) => boolean;
  /** Tries now, also after `close` and when the server said no. */
  reconnect: () => void;
  /** Ends it, until `reconnect` or another address. */
  close: () => void;
}

/** What to connect to: an address, a function that gives a fresh one for each try, or `null` for nothing. */
export type SocketAddress = string | null | (() => string | Promise<string>);

/** How long it has to hold until the pauses begin with the shortest again, in milliseconds. */
const HELD = 10_000;

const isRefusal = ({ code }: CloseEvent) => code === 1008 || (code >= 4000 && code < 5000);

type Answer = Pick<UseWebSocketReturn, "status" | "retryAt">;
const idle: Answer = { status: "idle", retryAt: null };

/** The connection of one component, which React only reads. */
function createConnection() {
  let options: UseWebSocketOptions;
  let address: SocketAddress = null;
  let answer = idle;
  let socket: WebSocket | undefined;
  /** Each try has a number. What belongs to an older one isn't heard any more. */
  let turn = 0;
  let failures = 0;
  let isFirst = true;
  let wasOpen = false;
  let isAsleep = false;
  let kept: SocketData[] = [];
  let pause: ReturnType<typeof setTimeout> | undefined;
  let beat: ReturnType<typeof setTimeout> | undefined;
  let held: ReturnType<typeof setTimeout> | undefined;
  const listeners = new Set<() => void>();

  const say = (status: SocketStatus, retryAt: number | null = null) => {
    if (status === answer.status && retryAt === answer.retryAt) return;
    answer = { status, retryAt };
    for (const listener of [...listeners]) listener();
  };
  const drop = (status: SocketStatus, retryAt: number | null = null) => {
    turn += 1;
    for (const timer of [pause, beat, held]) clearTimeout(timer);
    socket?.close();
    socket = undefined;
    say(status, retryAt);
  };

  const tryLater = () => {
    failures += 1;
    if (failures >= (options.retry?.attempts ?? Number.POSITIVE_INFINITY)) return drop("closed");
    const ms = backoffDelay(failures, options.retry);
    drop("waiting", Date.now() + ms);
    pause = setTimeout(connect, ms);
  };

  /** Anything that comes is a sign of life. */
  const listenForLife = () => {
    clearTimeout(beat);
    const { heartbeat } = options;
    if (!heartbeat) return;
    beat = setTimeout(() => {
      socket?.send(heartbeat.message);
      // Without waiting for the browser, which may take minutes to notice.
      beat = setTimeout(tryLater, heartbeat.timeout);
    }, heartbeat.every);
  };

  const connect = async () => {
    drop(isFirst ? "connecting" : "reconnecting");
    isFirst = false;
    isAsleep = false;
    const mine = turn;
    let to: string | null;
    try {
      // Also waits a moment for a plain address, so that StrictMode opens one socket and not two.
      to = await (typeof address === "function" ? address() : address);
    } catch {
      if (mine === turn) tryLater();
      return;
    }
    if (mine !== turn || to === null) return;
    let made: WebSocket;
    try {
      made = options.create?.(to) ?? new WebSocket(to, options.protocols);
    } catch (error) {
      // Not an address, or one that this page may not have. No later try would be better.
      drop("closed");
      reportError(error);
      return;
    }
    socket = made;
    made.onopen = (event) => {
      if (mine !== turn) return;
      const isReturn = wasOpen;
      wasOpen = true;
      held = setTimeout(() => {
        failures = 0;
      }, HELD);
      listenForLife();
      say("open");
      try {
        options.onOpen?.(event, isReturn);
      } finally {
        if (mine === turn) for (const data of kept.splice(0)) made.send(data);
      }
    };
    made.onmessage = (event) => {
      if (mine !== turn) return;
      listenForLife();
      options.onMessage(event.data, event);
    };
    made.onclose = (event) => {
      if (mine !== turn) return;
      let isWanted = !isRefusal(event);
      try {
        isWanted = options.shouldReconnect?.(event) ?? isWanted;
      } finally {
        if (isWanted) tryLater();
        else drop("closed");
        options.onClose?.(event);
      }
    };
  };

  const end = (status: SocketStatus) => {
    kept = [];
    isAsleep = false;
    drop(status);
  };

  return {
    read: () => answer,
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    use(nextAddress: SocketAddress, nextOptions: UseWebSocketOptions) {
      address = nextAddress;
      options = nextOptions;
    },
    start() {
      failures = 0;
      isFirst = true;
      wasOpen = false;
      if (address !== null) void connect();
      return () => end("idle");
    },
    /** The network is back, or somebody looks at the page again. */
    wake() {
      if (answer.status === "waiting") void connect();
    },
    /** A page that the browser keeps for the way back can't have a socket. */
    sleep() {
      if (answer.status === "idle" || answer.status === "closed") return;
      drop("waiting");
      isAsleep = true;
    },
    rise() {
      if (isAsleep) void connect();
    },
    actions: {
      send(data: SocketData) {
        if (answer.status === "open" && socket?.readyState === 1) {
          socket.send(data);
          return true;
        }
        const isOver = answer.status === "idle" || answer.status === "closed";
        if (isOver || kept.length >= (options.queue ?? 0)) return false;
        kept.push(data);
        return true;
      },
      reconnect() {
        if (address === null || (answer.status !== "waiting" && answer.status !== "closed")) return;
        failures = 0;
        void connect();
      },
      close() {
        if (address !== null) end("closed");
      },
    },
  };
}

/**
 * A WebSocket that comes back after a cut, with pauses that grow, and at once when the network does.
 * Another address ends the old connection, and `null` has none. Each component that calls it has a
 * connection of its own.
 */
export function useWebSocket(
  address: SocketAddress,
  options: UseWebSocketOptions,
): UseWebSocketReturn {
  const [connection] = useState(createConnection);
  const answer = useStore(connection.subscribe, connection.read, () => idle);

  useInsertionEffect(() => connection.use(address, options));
  // A function is mostly written in the render. It is asked at each try, and a new one isn't another address.
  const key = typeof address === "function" ? "a function" : address;
  // At once with the new `onMessage`, which must hear nothing of the old address.
  useIsomorphicLayoutEffect(() => connection.start(), [connection, key]);

  useEffect(() => {
    const stop = new AbortController();
    const listen = (target: EventTarget, type: string, listener: (event: Event) => void) =>
      target.addEventListener(type, listener, { signal: stop.signal });
    listen(window, "online", connection.wake);
    listen(document, "visibilitychange", () => {
      if (document.visibilityState === "visible") connection.wake();
    });
    listen(window, "pagehide", connection.sleep);
    listen(window, "pageshow", connection.rise);
    return () => stop.abort();
  }, [connection]);

  return { ...answer, ...connection.actions };
}
