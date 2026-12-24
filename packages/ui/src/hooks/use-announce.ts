"use client";

import { createElement, type ReactNode, useCallback, useEffect, useMemo, useRef } from "react";

export interface UseAnnounceOptions {
  /** How long a message waits for a newer one before it is spoken, in milliseconds. Default `500`. */
  delay?: number | undefined;
  /**
   * `"polite"` waits until the screen reader has finished its sentence, `"assertive"` interrupts it.
   * Default `"polite"`.
   */
  politeness?: "polite" | "assertive" | undefined;
}

export interface UseAnnounceReturn {
  /**
   * Speaks a message, in place of one that still waits. An empty one takes back what waits. The
   * function stays the same at every render.
   */
  announce: (message: string) => void;
  /** Can't be seen. Render it once, always, inside your component's own root. */
  region: ReactNode;
}

/** Long enough empty for a screen reader to take the same text as a new one. */
const GAP = 100;
/** After this the text goes, so that nobody comes across it while reading the page. */
const STAYS = 5000;

/**
 * Says a short message to screen readers. Of several in quick succession only the last is spoken, and
 * the same one twice is spoken twice. Nothing renders again.
 */
export function useAnnounce({
  delay = 500,
  politeness = "polite",
}: UseAnnounceOptions = {}): UseAnnounceReturn {
  const element = useRef<HTMLSpanElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const wait = useRef(delay);

  useEffect(() => {
    wait.current = delay;
  }, [delay]);

  // The text is written past React, which knows of no children here: a table that says how many rows
  // are left must not draw all of them again for it.
  const write = useCallback((text: string) => {
    if (element.current) element.current.textContent = text;
  }, []);

  useEffect(() => {
    // Left over from before the component was hidden, and is back.
    write("");
    return () => clearTimeout(timer.current);
  }, [write]);

  const announce = useCallback(
    (message: string) => {
      const later = (run: () => void, ms: number) => {
        timer.current = setTimeout(run, ms);
      };
      const say = () => {
        write(message);
        later(() => write(""), STAYS);
      };

      clearTimeout(timer.current);
      if (!message) {
        write("");
        return;
      }
      later(() => {
        if (element.current?.textContent !== message) {
          say();
          return;
        }
        write("");
        later(say, GAP);
      }, wait.current);
    },
    [write],
  );

  const region = useMemo(
    () =>
      // A span, since it may stand in a paragraph or a label.
      // eslint-disable-next-line -- it wants what an earlier render or an event left there
      createElement("span", {
        ref: element,
        "data-slot": "announcer",
        role: politeness === "assertive" ? "alert" : "status",
        "aria-atomic": true,
        className: "sr-only",
      }),
    [politeness],
  );

  return { announce, region };
}
