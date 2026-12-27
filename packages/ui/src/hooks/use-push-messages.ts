"use client";

import { useEffect, useState } from "react";
import { useStableCallback } from "./use-stable-callback.js";

/**
 * Whether messages come to this device. `"unknown"` until the first look, `"unsupported"` where the
 * browser has none, `"blocked"` when somebody refused them.
 */
export type PushMessagesStatus = "unknown" | "unsupported" | "blocked" | "off" | "on";

export interface UsePushMessagesOptions {
  /** Your server's public VAPID key, as base64url text: what `web-push generate-vapid-keys` prints. */
  publicKey: string;
  /** Hands the subscription to your server. Messages are on once it is done, and stay as they were when it fails. */
  save: (subscription: PushSubscriptionJSON) => unknown;
  /** Tells your server which one to forget, also one that was made with an older key. */
  remove?: ((endpoint: string) => unknown) | undefined;
}

interface State {
  status: PushMessagesStatus;
  /** Whether one of the functions is at work. */
  pending: boolean;
  /** What went wrong the last time, or `null`. The next call clears it. */
  error: Error | null;
}

export interface UsePushMessagesReturn extends State {
  /**
   * Asks for the permission if it has to, and turns messages on. Call it from a press. Resolves with
   * whether they are on.
   */
  subscribe: () => Promise<boolean>;
  /** Turns messages off. Resolves with whether they are off. */
  unsubscribe: () => Promise<boolean>;
}

/** How long a service worker may take to be ready, in ms. */
const READY = 30_000;
/** The same for a page that has none yet: it may be about to register one. */
const REGISTERED = 3_000;

/** What push needs, or `undefined` where the browser lacks a part of it. */
function parts() {
  try {
    const { serviceWorker } = navigator;
    const has = typeof PushManager !== "undefined" && typeof Notification !== "undefined";
    if (serviceWorker && has) return serviceWorker;
  } catch {
    // In a frame with a sandbox, asking for the worker is an error already.
  }
}

function toBytes(key: string): Uint8Array<ArrayBuffer> {
  const text = atob(key.replaceAll("-", "+").replaceAll("_", "/"));
  return Uint8Array.from(text, (letter) => letter.charCodeAt(0));
}

function isMadeWith(subscription: PushSubscription, key: Uint8Array): boolean {
  const { applicationServerKey } = subscription.options;
  if (!applicationServerKey) return false;
  const own = new Uint8Array(applicationServerKey);
  return own.length === key.length && own.every((byte, index) => byte === key[index]);
}

/** The service worker of the page. `ready` alone would wait for ever where there is none. */
async function findWorker(container: ServiceWorkerContainer): Promise<ServiceWorkerRegistration> {
  const known = await container.getRegistration();
  let timer: ReturnType<typeof setTimeout> | undefined;
  const late = new Promise<undefined>((resolve) => {
    timer = setTimeout(() => resolve(undefined), known ? READY : REGISTERED);
  });
  const found = await Promise.race([container.ready, late]);
  clearTimeout(timer);
  if (!found) throw new Error("This page has no service worker, which push messages come to.");
  return found;
}

const noop = () => {};
const asError = (cause: unknown) => (cause instanceof Error ? cause : new Error(String(cause)));

interface Call {
  kind: "on" | "off";
  answer: Promise<boolean>;
}

const start: State = { status: "unknown", pending: false, error: null };

/** Every use of the hook on the page: they speak of the same subscription. */
const lookers = new Set<() => unknown>();

function createPush(onChange: (state: State) => void, latest: () => UsePushMessagesOptions) {
  let state = start;
  let isAlive = false;
  let hasWorker = false;
  let looks = 0;
  /** The last call that isn't done. */
  let running: Call | undefined;

  function set(change: Partial<State>) {
    state = { ...state, ...change };
    if (isAlive) onChange(state);
  }

  async function read(): Promise<PushMessagesStatus> {
    const container = parts();
    if (!container) return "unsupported";
    let isOn = false;
    try {
      const registration = await container.getRegistration();
      hasWorker = registration !== undefined;
      const held = await registration?.pushManager.getSubscription();
      isOn = Boolean(held && isMadeWith(held, toBytes(latest().publicKey)));
    } catch {
      // What is wrong, such as with the key, comes out when somebody turns them on.
    }
    if (Notification.permission === "denied") return "blocked";
    return isOn ? "on" : "off";
  }

  async function look() {
    looks += 1;
    const mine = looks;
    const status = await read();
    // A call knows better than a look that began before it.
    if (mine === looks && !running) set({ status });
  }

  /** One after the other: turned off in the middle of turning on, they are off in the end. */
  function call(kind: "on" | "off", work: () => Promise<boolean>): Promise<boolean> {
    const before = running?.answer;
    looks += 1;
    set({ pending: true, error: null });
    const mine: Call = { kind, answer: Promise.resolve(false) };
    running = mine;
    mine.answer = (async () => {
      await before;
      try {
        return await work();
      } catch (cause) {
        set({ error: asError(cause) });
        return false;
      } finally {
        if (running === mine) {
          running = undefined;
          set({ pending: false });
          for (const other of lookers) if (other !== look) other();
        }
      }
    })();
    return mine.answer;
  }

  function subscribe(): Promise<boolean> {
    if (running?.kind === "on") return running.answer;
    const container = parts();
    // Before anything is waited for, as Safari asks only in the press itself. But not in vain: without a
    // worker nothing would come of it.
    const asked = container && hasWorker ? Notification.requestPermission() : undefined;
    return call("on", async () => {
      if (!container) throw new Error("This browser has no push messages.");
      const { pushManager } = await findWorker(container);
      const permission = await (asked ?? Notification.requestPermission());
      if (permission !== "granted") {
        set({ status: permission === "denied" ? "blocked" : "off" });
        return false;
      }
      const key = toBytes(latest().publicKey);
      // A browser refuses a second key while there is a subscription with the first.
      const old = await pushManager.getSubscription();
      const isKept = old !== null && isMadeWith(old, key);
      if (old && !isKept) {
        await old.unsubscribe();
        // Whether the server has forgotten it is no matter of the new one.
        await Promise.resolve(old.endpoint).then(latest().remove).catch(noop);
      }
      const subscription = await pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: key,
      });
      try {
        await latest().save(subscription.toJSON());
      } catch (error) {
        // The device isn't to wait for messages that no server knows of. One from before is known.
        if (!isKept) await subscription.unsubscribe().catch(noop);
        set({ status: isKept ? "on" : "off" });
        throw error;
      }
      set({ status: "on" });
      return true;
    });
  }

  function unsubscribe(): Promise<boolean> {
    if (running?.kind === "off") return running.answer;
    return call("off", async () => {
      const registration = await parts()?.getRegistration();
      const subscription = await registration?.pushManager.getSubscription();
      if (!subscription) {
        if (state.status === "on") set({ status: "off" });
        return true;
      }
      await subscription.unsubscribe();
      set({ status: "off" });
      try {
        await latest().remove?.(subscription.endpoint);
      } catch (cause) {
        // They are off all the same: the push service tells the server so at its next message.
        set({ error: asError(cause) });
      }
      return true;
    });
  }

  return {
    subscribe,
    unsubscribe,
    /** Looks now, and when people may have changed the permission: away from the page, or beside it. */
    watch() {
      isAlive = true;
      const onVisible = () => {
        if (!document.hidden) void look();
      };
      const wait = new AbortController();
      const { signal } = wait;
      void look();
      lookers.add(look);
      document.addEventListener("visibilitychange", onVisible, { signal });
      navigator.permissions
        ?.query({ name: "notifications" })
        .then((status) => status.addEventListener("change", look, { signal }))
        .catch(noop);
      return () => {
        isAlive = false;
        lookers.delete(look);
        wait.abort();
      };
    },
  };
}

/**
 * Turns push messages on and off for this device: those that come while your site is closed. It asks
 * for the permission, subscribes with your server's key and hands the subscription to your server.
 *
 * Your app registers the service worker that shows the messages, and your server sends them.
 */
export function usePushMessages(options: UsePushMessagesOptions): UsePushMessagesReturn {
  const { publicKey } = options;
  const latest = useStableCallback(() => options);
  const [state, setState] = useState(start);
  const [push] = useState(() => createPush(setState, latest));

  // biome-ignore lint/correctness/useExhaustiveDependencies: another key has it look again.
  useEffect(() => push.watch(), [push, publicKey]);

  return { ...state, subscribe: push.subscribe, unsubscribe: push.unsubscribe };
}
