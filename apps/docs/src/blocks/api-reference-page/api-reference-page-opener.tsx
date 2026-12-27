"use client";

import { useEffect } from "react";

/**
 * Opens the folds round a field when an address leads to it, which not every browser does by itself, and all
 * of them for paper. It draws nothing.
 */
export function ApiOpener() {
  useEffect(() => {
    const show = () => {
      let id = location.hash.slice(1);
      try {
        id = decodeURIComponent(id);
      } catch {
        // Not written by us, and then taken as it is.
      }
      const field = id ? document.getElementById(id) : null;
      let wasShut = false;
      for (let at = field?.closest("details"); at; at = at.parentElement?.closest("details")) {
        wasShut ||= !at.open;
        at.open = true;
      }
      if (wasShut) field?.scrollIntoView();
    };
    let opened: HTMLDetailsElement[] = [];
    const unfold = () => {
      opened = [
        ...document.querySelectorAll<HTMLDetailsElement>(
          "[data-slot=api-reference] details:not([open])",
        ),
      ];
      for (const each of opened) each.open = true;
    };
    const fold = () => {
      for (const each of opened) each.open = false;
      opened = [];
    };
    show();
    window.addEventListener("hashchange", show);
    window.addEventListener("beforeprint", unfold);
    window.addEventListener("afterprint", fold);
    return () => {
      window.removeEventListener("hashchange", show);
      window.removeEventListener("beforeprint", unfold);
      window.removeEventListener("afterprint", fold);
    };
  }, []);
  return null;
}
