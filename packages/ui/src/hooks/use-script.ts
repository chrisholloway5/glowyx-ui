"use client";

import { useEffect, useInsertionEffect, useRef, useState } from "react";
import { useStableCallback } from "./use-stable-callback.js";

/** `"idle"` without an address, `"error"` when the script failed or never finished. */
export type ScriptStatus = "idle" | "loading" | "ready" | "error";

export interface UseScriptOptions {
  /** The tag's id. Some scripts look for their own tag by it. */
  id?: string | undefined;
  /** The tag's nonce, for a page under a content security policy. */
  nonce?: string | undefined;
  /** The tag's integrity, so that the browser checks the file before it runs. */
  integrity?: string | undefined;
  /** How the tag asks for the file from another site. */
  crossOrigin?: "anonymous" | "use-credentials" | undefined;
  /** Loads it as a module: `type="module"`. Default `false`. */
  module?: boolean | undefined;
  /** Other attributes for the tag, such as `data-website-id`. */
  attributes?: Record<string, string> | undefined;
  /**
   * Asked after the script has loaded, for one that finishes later, such as a map that calls you
   * back: every 50 ms, ten seconds long. If it never says yes, the status is `"error"`. Without it
   * the script is ready when it has loaded.
   */
  isReady?: (() => boolean) | undefined;
}

type LoadStatus = "loading" | "ready" | "error";
type Outcome = "waiting" | "yes" | "no";

interface Entry {
  status: LoadStatus;
  element: HTMLScriptElement;
  listeners: Set<() => void>;
}

/**
 * What is known of each address, kept beside the page's own list of scripts. Two components that
 * need the same script share one tag, and one that mounts later hears that it is ready though the
 * load event has long passed.
 */
const entries = new Map<string, Entry>();

/** Whether the browser has fetched a file already: a tag in the HTML may have had its load event long ago. */
const wasFetched = (element: HTMLScriptElement) =>
  performance.getEntriesByName(element.src, "resource").length > 0;

function createTag(src: string, options: UseScriptOptions): HTMLScriptElement {
  const element = document.createElement("script");
  element.src = src;
  if (options.id) element.setAttribute("id", options.id);
  if (options.nonce) element.setAttribute("nonce", options.nonce);
  if (options.integrity) element.setAttribute("integrity", options.integrity);
  if (options.module) element.type = "module";
  if (options.crossOrigin) element.crossOrigin = options.crossOrigin;
  for (const [name, value] of Object.entries(options.attributes ?? {})) {
    element.setAttribute(name, value);
  }
  return element;
}

function settle(entry: Entry, status: LoadStatus) {
  if (entry.status === status) return;
  entry.status = status;
  for (const listener of [...entry.listeners]) listener();
}

/** The tag for `src`, made or taken from the page, with its state kept beside it. */
function ensure(src: string, options: UseScriptOptions): Entry {
  const known = entries.get(src);
  // A script that failed is taken away, so that mounting again tries again.
  if (known && known.status !== "error") return known;
  const existing = [...document.scripts].find((script) => script.getAttribute("src") === src);
  const element = existing ?? createTag(src, options);
  const status = existing && wasFetched(existing) ? "ready" : "loading";
  const entry: Entry = { status, element, listeners: new Set() };
  element.addEventListener("load", () => settle(entry, "ready"));
  element.addEventListener("error", () => {
    element.remove();
    settle(entry, "error");
  });
  // Unmounting leaves the tag, for a script can't be undone, only its tag.
  if (!existing) document.head.append(element);
  entries.set(src, entry);
  return entry;
}

function loadStatusOf(src: string): LoadStatus {
  return entries.get(src)?.status ?? "loading";
}

/**
 * Loads somebody else's script once, when it is allowed, and says when it is ready. `null` waits,
 * for consent or for a press. Two components that need the same script share one tag, and one that
 * mounts later is ready at once. Setting the address back to `null` stops nothing that has run.
 * On a server it is `"loading"`, or `"idle"` for `null`.
 */
export function useScript(src: string | null, options: UseScriptOptions = {}): ScriptStatus {
  const { isReady } = options;
  const [seen, setSeen] = useState<{ src: string | null; load: LoadStatus; outcome: Outcome }>(
    () => ({ src, load: src ? loadStatusOf(src) : "loading", outcome: "waiting" }),
  );
  // While rendering, not in an effect: a new address is never shown with the old one's answer.
  if (seen.src !== src) {
    setSeen({ src, load: src ? loadStatusOf(src) : "loading", outcome: "waiting" });
  }

  const latest = useRef(options);
  useInsertionEffect(() => {
    latest.current = options;
  });

  const ask = useStableCallback(isReady);

  useEffect(() => {
    if (!src) return;
    const entry = ensure(src, latest.current);
    const notify = () => setSeen((now) => (now.src === src ? { ...now, load: entry.status } : now));
    entry.listeners.add(notify);
    notify();
    return () => {
      entry.listeners.delete(notify);
    };
  }, [src]);

  const waits = seen.src === src && seen.load === "ready" && seen.outcome === "waiting" && !!ask;
  // Only once the script has run: until then there is nobody to ask, and the ten seconds begin there.
  useEffect(() => {
    if (!waits) return;
    const finish = (outcome: Outcome) =>
      setSeen((now) => (now.src === src ? { ...now, outcome } : now));
    let asked = 0;
    const askNow = () => {
      if (ask()) finish("yes");
      else if (++asked > 200) finish("no");
      else return;
      clearInterval(timer);
    };
    const timer = setInterval(askNow, 50);
    askNow();
    return () => clearInterval(timer);
  }, [waits, src, ask]);

  const fresh = seen.src === src;
  const load = fresh ? seen.load : src ? loadStatusOf(src) : "loading";
  const outcome = fresh ? seen.outcome : "waiting";
  if (!src) return "idle";
  if (load === "error") return "error";
  if (load === "loading") return "loading";
  if (!isReady) return "ready";
  if (outcome === "yes") return "ready";
  if (outcome === "no") return "error";
  return "loading";
}
