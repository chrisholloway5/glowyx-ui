"use client";

import { useEffect } from "react";

const warned = new Set<string>();
let waiting = false;

/** Says once for each width that a barcode is wider than its box. */
function check() {
  waiting = false;
  for (const code of document.querySelectorAll<HTMLElement>("[data-slot=barcode-code]")) {
    const [width, room] = [code.offsetWidth, code.parentElement?.clientWidth ?? 0];
    // Not laid out, as in a tab that isn't open, it has none.
    if (room === 0 || width <= room) continue;
    const message = `a Barcode is ${width}px wide and its box has ${room}px, so it can't be scanned. It never shrinks: give it more room, a smaller moduleWidth or a shorter value.`;
    if (warned.has(message)) continue;
    warned.add(message);
    console.warn(`Glowyx UI: ${message}`);
  }
}

/**
 * Draws nothing, and says in development when a Barcode doesn't fit. In a file of its own, so that a
 * Barcode on a page for your visitors needs no script.
 */
export function BarcodeCheck(): null {
  useEffect(() => {
    // Once for a whole sheet of labels, when all of them are there.
    if (waiting) return;
    waiting = true;
    queueMicrotask(check);
  });
  return null;
}
