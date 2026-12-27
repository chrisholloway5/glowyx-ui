"use client";

import { useMemo, useSyncExternalStore } from "react";
import {
  type Appearance,
  appearance as first,
} from "@/components/settings-appearance/settings-appearance-data";

/** How dates, times and sums are written for whoever sits here. */
export type Formats = Pick<Appearance, "language" | "timeZone" | "clock" | "weekStartsOn">;

const SHELF = "formats";
const listeners = new Set<() => void>();

const pick = ({ language, timeZone, clock, weekStartsOn }: Formats): Formats => ({
  language,
  timeZone,
  clock,
  weekStartsOn,
});

function read(): string {
  try {
    return localStorage.getItem(SHELF) ?? "";
  } catch {
    return "";
  }
}

/** Keeps them in this browser. What stands in the account is copied here too, so a page has it at once. */
export function keepFormats(formats: Formats): void {
  try {
    localStorage.setItem(SHELF, JSON.stringify(pick(formats)));
  } catch {
    // A browser that keeps nothing writes them as the site does.
  }
  for (const listener of listeners) listener();
}

function onChange(listener: () => void) {
  listeners.add(listener);
  window.addEventListener("storage", listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
}

/** Somebody may have written anything there, and a language that isn't one would stop the page. */
function checked(text: string): Formats {
  try {
    const formats = { ...pick(first), ...JSON.parse(text) };
    new Intl.DateTimeFormat(formats.language, { timeZone: formats.timeZone });
    return formats;
  } catch {
    return pick(first);
  }
}

export function useFormats() {
  const text = useSyncExternalStore(onChange, read, () => "");
  return useMemo(() => {
    const formats = checked(text);
    const { language, clock, timeZone } = formats;
    const locale = clock ? `${language}-u-hc-${clock === "12" ? "h12" : "h23"}` : language;
    return { formats, locale, timeZone };
  }, [text]);
}
