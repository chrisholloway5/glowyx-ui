import { useSyncExternalStore } from "react";
import { site } from "@/content/site";
import { isWay, type WayId } from "@/content/ways";

/** What somebody has set for themselves. It is kept in this browser. */
export interface Settings {
  way: WayId;
  /** How the assistant should answer, in one's own words. It goes along with every question. */
  manner: string;
  /** What sends a question: Enter, or Ctrl and Enter for people who write in paragraphs. */
  send: "enter" | "mod-enter";
  /** What a screen reader is told of an answer: all of it when it is short, all of it always, or that it is there. */
  aloud: "short" | "whole" | "state";
  /** What the stand-in does wrong, until the page is closed. */
  pretend: string;
}

export const usual: Settings = {
  way: "quick",
  manner: "",
  send: "enter",
  aloud: "short",
  pretend: "",
};

const KEY = `${site.keptAs}-settings`;
/** In an address, and for as long as the tab is open. */
const PRETEND = "pretend";
let now: Settings | undefined;
const listeners = new Set<() => void>();

function read(): Settings {
  const next = { ...usual };
  try {
    const kept: Partial<Settings> = JSON.parse(localStorage.getItem(KEY) ?? "{}");
    if (isWay(kept.way)) next.way = kept.way;
    if (typeof kept.manner === "string") next.manner = kept.manner;
    if (kept.send === "mod-enter") next.send = kept.send;
    if (kept.aloud === "whole" || kept.aloud === "state") next.aloud = kept.aloud;
    next.pretend =
      new URLSearchParams(location.search).get(PRETEND) ?? sessionStorage.getItem(PRETEND) ?? "";
  } catch {
    // A browser that keeps nothing, or something else under this name.
  }
  return next;
}

export function settings(): Settings {
  now ??= read();
  return now;
}

/** Gives `false` when the browser doesn't keep it. It then counts until the page is closed. */
export function set(change: Partial<Settings>): boolean {
  now = { ...settings(), ...change };
  for (const listener of listeners) listener();
  try {
    const { pretend, ...kept } = now;
    sessionStorage.setItem(PRETEND, pretend);
    localStorage.setItem(KEY, JSON.stringify(kept));
    return true;
  } catch {
    return false;
  }
}

function listen(listener: () => void) {
  const other = ({ key }: StorageEvent) => {
    if (key !== null && key !== KEY) return;
    now = undefined;
    listener();
  };
  listeners.add(listener);
  window.addEventListener("storage", other);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", other);
  };
}

export const useSettings = (): Settings => useSyncExternalStore(listen, settings, () => usual);
