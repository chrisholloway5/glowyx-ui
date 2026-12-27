"use client";

import { type RefObject, useCallback, useEffect, useInsertionEffect, useRef } from "react";
import { useAttach } from "./use-attach.js";
import { useStableCallback } from "./use-stable-callback.js";

export interface UseFrameMessagesOptions<Incoming = unknown> {
  /** The iframe to talk with. Without it, it is the page around this one. */
  frame?: RefObject<HTMLIFrameElement | null> | undefined;
  /**
   * Whose page it has to be, such as `"https://pay.example.com"`. `"null"` for an iframe with
   * `sandbox` but without `allow-same-origin`: it can only be heard. `"*"` throws.
   */
  origin: string;
  /** Called with each message of that page. */
  onMessage: (data: Incoming, event: MessageEvent) => void;
  /** Whether a message has the form you expect. What it turns down is left out. */
  accepts?: ((data: unknown) => data is Incoming) | undefined;
}

/** This many messages wait for a frame that loads. After that the oldest go. */
const KEPT = 50;

function originOf(address: string): string {
  if (address === "null") return address;
  let origin = "null";
  try {
    ({ origin } = new URL(address));
  } catch {
    // Said below.
  }
  // "localhost:3000" is an address, too: one of the scheme "localhost", which has no origin.
  if (origin === "null")
    throw new Error(
      `Glowyx UI: useFrameMessages needs the origin of the other page, such as "https://pay.example.com", and got "${address}".`,
    );
  return origin;
}

/**
 * Whether the page in the frame stood before anybody could hear its load event, as on a page that a
 * server drew. A frame starts with an empty page of our own, and a page of others is hidden from us.
 */
function hasLoaded({ contentWindow: inside }: HTMLIFrameElement): boolean {
  if (!inside) return false;
  // Another site's window hides even its prototype. Asked for its document, Safari would write an
  // error into the console.
  if (Object.getPrototypeOf(inside) === null) return document.readyState === "complete";
  const { readyState, URL: address } = inside.document;
  return readyState === "complete" && address !== "about:blank";
}

/**
 * Talks with the page in an iframe, or with the page around this one, and hears nobody else: the
 * window and the origin are compared for each message.
 *
 * Gives the function that sends. It returns whether there was somebody to send to. What is sent while
 * the frame loads waits for it.
 */
export function useFrameMessages<Outgoing = unknown, Incoming = unknown>({
  frame,
  origin: address,
  onMessage,
  accepts,
}: UseFrameMessagesOptions<Incoming>): (message: Outgoing) => boolean {
  const origin = originOf(address);
  const line = useRef({ isOpen: false, isReady: false, waiting: [] as Outgoing[] });
  const parent = useRef<HTMLIFrameElement>(null);

  /** The window at the other end. A page that stands alone is its own parent. */
  const other = () => {
    if (frame) return frame.current?.contentWindow ?? null;
    return window.parent === window ? null : window.parent;
  };

  const ready = useStableCallback(() => {
    line.current.isReady = true;
    const { waiting } = line.current;
    line.current.waiting = [];
    for (const message of waiting) other()?.postMessage(message, origin);
  });

  const send = useStableCallback((message: Outgoing) => {
    const target = other();
    if (!line.current.isOpen || !target) return false;
    if (origin === "null")
      throw new Error(
        'Glowyx UI: an iframe with the origin "null" can only be heard, for browsers send nothing to it. Give it allow-same-origin, or an address of its own.',
      );
    if (!frame || line.current.isReady) target.postMessage(message, origin);
    // A copy, as the browser makes one: what can't be copied throws here, and not when nobody waits.
    else line.current.waiting = [...line.current.waiting, structuredClone(message)].slice(-KEPT);
    return true;
  });

  const hear = useStableCallback((event: MessageEvent) => {
    if (event.source === null || event.source !== other() || event.origin !== origin) return;
    // Who speaks can also listen.
    if (!line.current.isReady) ready();
    const data: unknown = event.data;
    if (!accepts || accepts(data)) onMessage(data as Incoming, event);
  });

  // Before all other effects: a child may send in one of its own.
  useInsertionEffect(() => {
    const { current } = line;
    current.isOpen = true;
    return () => {
      current.isOpen = false;
    };
  }, []);
  useEffect(() => {
    window.addEventListener("message", hear);
    return () => window.removeEventListener("message", hear);
  }, [hear]);

  const attach = useCallback(
    (element: HTMLIFrameElement) => {
      const look = () => {
        if (hasLoaded(element)) ready();
      };
      look();
      element.addEventListener("load", ready);
      // The frame may have loaded before this heard of it, while the page around it had not.
      window.addEventListener("load", look);
      return () => {
        element.removeEventListener("load", ready);
        window.removeEventListener("load", look);
        line.current.isReady = false;
      };
    },
    [ready],
  );
  useAttach(frame ?? parent, attach);

  // What waited for one page is no business of another.
  const lastOrigin = useRef(origin);
  useEffect(() => {
    if (lastOrigin.current === origin) return;
    lastOrigin.current = origin;
    line.current.isReady = false;
    line.current.waiting = [];
  }, [origin]);

  return send;
}
