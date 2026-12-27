"use client";

import { useEffect, useInsertionEffect, useState } from "react";

export interface UseSendOnLeaveOptions {
  /** `false` sends nothing. Default `true`. */
  enabled?: boolean | undefined;
  /** Headers of the request. A plain object as the body gets `Content-Type: application/json`. */
  headers?: Record<string, string> | undefined;
  /** How it went, if the page is still there to hear it. `false` also for a body that is too large. */
  onSent?: ((ok: boolean) => void) | undefined;
}

export interface UseSendOnLeaveReturn {
  /**
   * Sends now what would be sent on leaving, such as before the app's own navigation. `false` when
   * nothing went: there was nothing new, it was too large, or it is switched off.
   */
  sendNow: () => boolean;
}

/** What a browser lets a page send while it goes, for all such requests together. */
const LIMIT = 64 * 1024;

type Body = BodyInit | object | null;

const bytes = (text: string) => new TextEncoder().encode(text).length;

/** The body as `fetch` takes it, its size, and what tells it apart from another one. */
function read(body: Exclude<Body, null>) {
  if (typeof body === "string" || body instanceof URLSearchParams) {
    const text = String(body);
    return { body, size: bytes(text), key: text as unknown };
  }
  if (body instanceof Blob) {
    return { body, size: body.size, key: body as unknown };
  }
  if (body instanceof ArrayBuffer || ArrayBuffer.isView(body)) {
    return { body: body as BodyInit, size: body.byteLength, key: body as unknown };
  }
  if (body instanceof FormData) {
    const parts = [...body].map(([name, value]) =>
      typeof value === "string"
        ? [name, value]
        : [name, value.name, value.size, value.lastModified],
    );
    const text = JSON.stringify(parts);
    let size = bytes(text);
    for (const [, value] of body) if (typeof value !== "string") size += value.size;
    return { body, size, key: text as unknown };
  }
  const text = JSON.stringify(body);
  return { body: text, size: bytes(text), key: text as unknown, json: true };
}

function createSender() {
  let url = "";
  let get: () => Body;
  let options: UseSendOnLeaveOptions = {};
  let last: { url: string; key: unknown } | undefined;
  let gone = false;

  const send = (): boolean => {
    const { enabled = true, headers, onSent } = options;
    if (!enabled) return false;
    try {
      const given = get();
      if (given === null) return false;
      const { body, size, key, json } = read(given);
      if (last && last.url === url && Object.is(last.key, key)) return false;
      if (size > LIMIT) {
        console.warn(
          `Glowyx UI: useSendOnLeave sends at most ${LIMIT} bytes, and this body has ${size}. Send large things before the page is left.`,
        );
        onSent?.(false);
        return false;
      }
      const all = new Headers(headers);
      if (json && !all.has("content-type")) all.set("content-type", "application/json");
      const mine = { url, key };
      last = mine;
      const ended = (ok: boolean) => {
        // A failed one may be sent again.
        if (!ok && last === mine) last = undefined;
        if (!gone) onSent?.(ok);
      };
      if ("keepalive" in Request.prototype) {
        fetch(url, { method: "POST", body, headers: all, keepalive: true }).then(
          (response) => ended(response.ok),
          () => ended(false),
        );
        return true;
      }
      // A beacon takes no headers: the type goes with the body.
      const type = all.get("content-type");
      const sent = navigator.sendBeacon(
        url,
        type ? new Blob([body as BlobPart], { type }) : (body as BodyInit),
      );
      ended(sent);
      return sent;
    } catch (error) {
      if (typeof reportError === "function") reportError(error);
      else console.error(error);
      return false;
    }
  };

  return {
    send,
    use(nextUrl: string, nextGet: () => Body, next: UseSendOnLeaveOptions) {
      url = nextUrl;
      get = nextGet;
      options = next;
    },
    listen() {
      gone = false;
      const hidden = () => {
        if (document.visibilityState === "hidden") send();
      };
      const leaving = () => void send();
      // Phones often give no more than the first. `unload` would keep the page out of the back cache.
      document.addEventListener("visibilitychange", hidden);
      window.addEventListener("pagehide", leaving);
      return () => {
        gone = true;
        document.removeEventListener("visibilitychange", hidden);
        window.removeEventListener("pagehide", leaving);
      };
    },
  };
}

/**
 * Sends the last words when somebody closes the page or changes the app: once, without holding them
 * up. The same body is not sent twice. Nothing promises that it arrives, so save what matters before.
 */
export function useSendOnLeave(
  url: string,
  getBody: () => BodyInit | object | null,
  options: UseSendOnLeaveOptions = {},
): UseSendOnLeaveReturn {
  const [sender] = useState(createSender);
  useInsertionEffect(() => sender.use(url, getBody, options));
  useEffect(() => sender.listen(), [sender]);
  return { sendNow: sender.send };
}
