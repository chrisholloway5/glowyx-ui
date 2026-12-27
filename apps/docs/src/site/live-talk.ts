"use client";

import { type RefObject, useCallback, useEffect, useRef } from "react";
import { type Mode, setTemplateMode, templateMode } from "./template-mode";

/** What a live template says, in its frame. It says its mode only when its own switch was pressed. */
interface Said {
  page?: unknown;
  /** It has just loaded, and wants to know the mode. */
  awake?: unknown;
  mode?: unknown;
}

/** What it is told: a mode to take, or to say which page it shows. */
type Told = { mode: Mode } | { asks: true };

/** Where a template stands that has an address of its own, or nothing for one at ours. */
export const originOf = (live: string) =>
  /^https?:/.test(live) ? new URL(live).origin : undefined;

/**
 * Whether the frame holds a page of another address. A frame that is still empty holds one of ours. Asked for its
 * place and not for its `contentDocument`: Safari writes an error into the console for each such look.
 */
export function isForeign(frame: HTMLIFrameElement): boolean {
  try {
    return frame.contentWindow?.location.href === null;
  } catch {
    return true;
  }
}

/**
 * A template at an address of its own can't be looked into, and has its own storage. So it and the page around
 * it send each other word: which page it shows, and the mode. The other side is scripts/docs/live-talk.ts. For
 * a template at this address it does nothing.
 *
 * Gives what to call each time something has loaded in the frame.
 */
export function useLiveTalk(
  frame: RefObject<HTMLIFrameElement | null>,
  live: string,
  mode: Mode | undefined,
  /** Told the path of the page in the frame, or nothing for a page that says none, as somebody else's. */
  onPage: (path: string | undefined) => void,
): () => void {
  const origin = originOf(live);
  /** Whether the page in the frame has said a word. Nothing until one has loaded. */
  const heard = useRef<boolean>(undefined);
  const tell = useCallback(
    (word: Told) => {
      const box = frame.current;
      if (origin && box && isForeign(box)) box.contentWindow?.postMessage(word, origin);
    },
    [frame, origin],
  );

  useEffect(() => {
    if (!origin) return;
    const listen = ({ origin: from, source, data }: MessageEvent<Said | null>) => {
      if (from !== origin || source !== frame.current?.contentWindow || !data) return;
      if (typeof data.page === "string") {
        heard.current = true;
        onPage(data.page);
      }
      if (data.mode === "light" || data.mode === "dark") setTemplateMode(data.mode);
      if (data.awake === true) tell({ mode: templateMode() });
    };
    addEventListener("message", listen);
    return () => removeEventListener("message", listen);
  }, [frame, origin, onPage, tell]);

  // biome-ignore lint/correctness/useExhaustiveDependencies: each new mode is told
  useEffect(() => tell({ mode: templateMode() }), [mode, tell]);

  return useCallback(() => {
    if (!origin) return;
    // A template speaks before it has loaded, so one that is silent is somebody else's page. The first may
    // have spoken before this page woke up.
    if (heard.current === false) onPage(undefined);
    if (!heard.current) tell({ asks: true });
    heard.current = false;
  }, [origin, onPage, tell]);
}
