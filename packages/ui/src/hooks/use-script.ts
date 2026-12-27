"use client";

import { useEffect, useInsertionEffect, useRef, useState } from "react";
import { useStore } from "../lib/use-store.js";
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
   * back: every 50 ms, ten seconds long. An error in it counts as not yet. If it never says yes, the
   * status is `"error"`. Without it the script is ready when it has loaded.
   */
  isReady?: (() => boolean) | undefined;
}

type LoadStatus = "loading" | "ready" | "error";

/**
 * What is known of each address, kept beside the page's own list of scripts. Two components that
 * need the same script share one tag, and one that mounts later hears that it is ready though the
 * load event has long passed.
 */
const known = new Map<string, LoadStatus>();
const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function settle(src: string, status: LoadStatus) {
  known.set(src, status);
  for (const listener of [...listeners]) listener();
}

/** How long `isReady` is asked, in milliseconds. */
const PATIENCE = 10_000;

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

/** Sees to it that the page has a tag for `src`, its own or a new one. */
function ensure(src: string, options: UseScriptOptions) {
  const status = known.get(src);
  // A script that failed is taken away, so that mounting again tries again.
  if (status && status !== "error") return;
  const tag = createTag(src, options);
  // By the whole address, however it is written.
  const existing = [...document.scripts].find((script) => script.src === tag.src);
  const element = existing ?? tag;
  element.addEventListener("load", () => settle(src, "ready"));
  element.addEventListener("error", () => {
    element.remove();
    settle(src, "error");
  });
  // Unmounting leaves the tag, for a script can't be undone, only its tag.
  if (!existing) document.head.append(element);
  settle(src, existing && wasFetched(existing) ? "ready" : "loading");
}

/**
 * Loads somebody else's script once, when it is allowed, and says when it is ready. `null` waits,
 * for consent or for a press. Two components that need the same script share one tag, and one that
 * mounts later is ready at once. Setting the address back to `null` stops nothing that has run.
 * On a server it is `"loading"`, or `"idle"` for `null`.
 */
export function useScript(src: string | null, options: UseScriptOptions = {}): ScriptStatus {
  const { isReady } = options;
  // On a server and while React takes its page over nothing is there yet, though a neighbour may have loaded it.
  const load = useStore<LoadStatus>(
    subscribe,
    () => (src && known.get(src)) || "loading",
    () => "loading",
  );
  /** What `isReady` came to, and for which address. */
  const [asked, setAsked] = useState<{ src: string; isReady: boolean } | null>(null);
  const answer = asked?.src === src ? asked?.isReady : undefined;

  const latest = useRef(options);
  useInsertionEffect(() => {
    latest.current = options;
  });
  useEffect(() => {
    if (src) ensure(src, latest.current);
  }, [src]);

  const ask = useStableCallback(isReady);
  const waits = load === "ready" && answer === undefined && isReady !== undefined;
  // Only once the script has run: until then there is nobody to ask, and the ten seconds begin there.
  useEffect(() => {
    if (!src || !waits) return;
    const began = performance.now();
    const look = () => {
      let isThere = false;
      try {
        isThere = ask() === true;
      } catch {
        // `maps.Map` before there is a `maps`: not yet.
      }
      if (isThere || performance.now() - began > PATIENCE) setAsked({ src, isReady: isThere });
    };
    const timer = setInterval(look, 50);
    look();
    return () => clearInterval(timer);
  }, [waits, src, ask]);

  if (!src) return "idle";
  if (load !== "ready" || !isReady) return load;
  if (answer === undefined) return "loading";
  return answer ? "ready" : "error";
}
