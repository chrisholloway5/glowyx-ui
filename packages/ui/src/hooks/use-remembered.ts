"use client";

import {
  useCallback,
  useEffect,
  useInsertionEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import {
  attributeText,
  cookieText,
  decodeRemembered,
  encodeRemembered,
  type RememberedRules,
  rememberedAttribute,
} from "../lib/remembered.js";

type Text = string | null | undefined;

/**
 * A place of your own to keep things in, such as the person's account. Make it once, outside the
 * component: another one is taken up only together with another key.
 */
export interface RememberedStore {
  /** The text stored under the key, now or later. `null` or `undefined` when there is none. */
  get: (key: string) => Text | Promise<Text>;
  /** Stores the text. `null` takes away what is there. */
  set: (key: string, text: string | null) => unknown;
  /** Calls back when something has changed elsewhere: it is then read again. Returns what ends that. */
  subscribe?: ((callback: () => void) => () => void) | undefined;
}

export interface UseRememberedOptions<T> extends RememberedRules<T> {
  /** The value while nothing is stored. */
  defaultValue: T;
  /**
   * Where it is stored: `"local"` for good, `"session"` until the tab is closed, `"cookie"` where a
   * server can read it, or a store of your own. Default `"local"`.
   */
  store?: "local" | "session" | "cookie" | RememberedStore | undefined;
  /** What the server has read, for the first render. `known` is then `true` from the start. */
  serverValue?: T | undefined;
}

export interface UseRememberedReturn<T> {
  /** The stored value, or `defaultValue`. */
  value: T;
  /** Changes the value at once, and stores it. Takes a function of the last value, too. */
  setValue: (next: T | ((last: T) => T)) => void;
  /** Takes away what is stored: the value is `defaultValue` again. */
  forget: () => void;
  /** `false` on a server, and until the stored answer has been read. */
  known: boolean;
}

/** How long a write waits for the next one, such as while a panel is dragged. */
const WRITE_AFTER = 200;
/** How long an answer of a store of your own may take before nothing counts as stored. */
const ANSWER_WITHIN = 3000;
/** Browsers keep a cookie for no longer than this. */
const COOKIE_DAYS = 400;

const browserStores = {
  local: {
    get: (key: string) => localStorage.getItem(key),
    set: (key: string, text: string | null) =>
      text === null ? localStorage.removeItem(key) : localStorage.setItem(key, text),
  },
  session: {
    get: (key: string) => sessionStorage.getItem(key),
    set: (key: string, text: string | null) =>
      text === null ? sessionStorage.removeItem(key) : sessionStorage.setItem(key, text),
  },
  cookie: {
    get: (key: string) => cookieText(document.cookie, key),
    set: (key: string, text: string | null, days = COOKIE_DAYS) => {
      const age = text === null ? 0 : Math.round(Math.min(days, COOKIE_DAYS) * 86_400);
      // biome-ignore lint/suspicious/noDocumentCookie: the Cookie Store API is missing in some browsers, and answers late.
      document.cookie = `${encodeURIComponent(key)}=${encodeURIComponent(text ?? "")}; path=/; max-age=${age}; samesite=lax`;
    },
  },
};

type Store = NonNullable<UseRememberedOptions<unknown>["store"]>;

/** What all the pieces with one key in one store share. */
interface Cell {
  read: () => Text;
  write: (text: string | null, days?: number) => void;
  subscribe: (listener: () => void) => () => void;
}

/** The cells that have something to write. */
const unwritten = new Set<() => void>();
const writeAll = () => {
  // A copy: a write that has to wait comes back into the set.
  for (const write of [...unwritten]) write();
};
/** Every piece on the page that reads a browser's store. */
const readers = new Set<() => void>();
const readAll = () => {
  for (const read of readers) read();
};

let listening = false;
function listenOnce() {
  if (listening) return;
  listening = true;
  // A page that is left may never run its timers again.
  window.addEventListener("pagehide", writeAll);
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "hidden") writeAll();
    // No event tells of a cookie that another tab has set, nor a page kept for Back of anything.
    else readAll();
  });
  window.addEventListener("pageshow", readAll);
  window.addEventListener("storage", readAll);
}

/** Calls `write` 200 ms after the first of several calls, or when the page is left. */
function writeLater(write: () => void): () => void {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const run = () => {
    clearTimeout(timer);
    timer = undefined;
    unwritten.delete(run);
    write();
  };
  return () => {
    listenOnce();
    unwritten.add(run);
    timer ??= setTimeout(run, WRITE_AFTER);
  };
}

/** For what isn't stored: lives as long as the component. */
function memoryCell(): Cell {
  let text: string | null = null;
  const listeners = new Set<() => void>();
  return {
    read: () => text,
    write: (next) => {
      text = next;
      for (const listener of listeners) listener();
    },
    subscribe: (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
}

function browserCell(name: keyof typeof browserStores, key: string): Cell {
  const store = browserStores[name];
  /** What isn't written yet, or couldn't be: it then lasts for this visit. */
  let text: Text;
  let days: number | undefined;
  const listeners = new Set<() => void>();
  const stored = () => {
    try {
      return store.get(key);
    } catch {
      return null;
    }
  };
  const later = writeLater(() => {
    if (text === undefined) return;
    try {
      store.set(key, text, days);
    } catch {
      // Full, or forbidden.
    }
    // A cookie that is too long or not wanted is dropped without a word, so look.
    if (stored() === text) text = undefined;
  });
  return {
    read: () => (text === undefined ? stored() : text),
    write: (next, nextDays) => {
      text = next;
      days = nextDays;
      later();
      for (const listener of listeners) listener();
    },
    subscribe: (listener) => {
      listenOnce();
      listeners.add(listener);
      readers.add(listener);
      return () => {
        listeners.delete(listener);
        readers.delete(listener);
      };
    },
  };
}

function ownCell(store: RememberedStore, key: string): Cell {
  let text: Text;
  /** Goes up with every question and every write: an answer to an older question doesn't count. */
  let turn = 0;
  /** A write that the store hasn't taken, or never will: what it has is older. */
  let ahead = false;
  let writing = false;
  let stop: (() => void) | undefined;
  const listeners = new Set<() => void>();
  const take = (next: string | null) => {
    if (next === text) return;
    text = next;
    for (const listener of listeners) listener();
  };
  const ask = async () => {
    if (ahead) return;
    turn += 1;
    const mine = turn;
    const late = setTimeout(() => {
      if (mine === turn && text === undefined) take(null);
    }, ANSWER_WITHIN);
    let answer: Text;
    try {
      answer = await store.get(key);
    } catch {
      // It couldn't be read. What is known already stays.
      answer = text;
    }
    clearTimeout(late);
    if (mine === turn) take(answer ?? null);
  };
  const later = writeLater(async () => {
    // Two at once could arrive in the wrong order. A page that is left can't wait.
    if (writing && document.visibilityState !== "hidden") {
      later();
      return;
    }
    writing = true;
    const mine = turn;
    try {
      await store.set(key, text ?? null);
      if (mine === turn) ahead = false;
    } catch {
      // It stays for this visit.
    }
    writing = false;
  });
  return {
    read: () => text,
    write: (next) => {
      turn += 1;
      ahead = true;
      take(next);
      later();
    },
    subscribe: (listener) => {
      listeners.add(listener);
      if (listeners.size === 1) {
        stop = store.subscribe?.(ask);
        ask();
      }
      return () => {
        listeners.delete(listener);
        if (listeners.size === 0) stop?.();
      };
    },
  };
}

const cells = new Map<Store, Map<string, Cell>>();

/** Only in the browser: on a server, what one person has stored must not reach the next. */
function cellOf(store: Store, key: string): Cell {
  let ofStore = cells.get(store);
  if (!ofStore) {
    ofStore = new Map();
    cells.set(store, ofStore);
  }
  let cell = ofStore.get(key);
  if (!cell) {
    cell = typeof store === "string" ? browserCell(store, key) : ownCell(store, key);
    ofStore.set(key, cell);
  }
  return cell;
}

let frame = 0;

/** Puts `data-restoring` on `<html>` until the page has been painted once. */
function restoring() {
  const root = document.documentElement;
  root.setAttribute("data-restoring", "");
  cancelAnimationFrame(frame);
  frame = requestAnimationFrame(() => {
    frame = requestAnimationFrame(() => root.removeAttribute("data-restoring"));
  });
}

const unknownYet = () => undefined;

/** Deeper than this nobody looks: what holds itself would have no end. */
const DEEPEST = 8;

/** Whether two values say the same: lists and plain objects by what is in them, all else by itself. */
function saysSame(a: unknown, b: unknown, depth = 0): boolean {
  if (Object.is(a, b)) return true;
  if (typeof a !== "object" || typeof b !== "object" || !a || !b || depth > DEEPEST) return false;
  const kind = Object.getPrototypeOf(a);
  // Two dates or two maps have no entries, and may differ all the same.
  if (kind !== Object.prototype && !(Array.isArray(a) && Array.isArray(b))) return false;
  const one = Object.entries(a);
  const other = new Map(Object.entries(b));
  return (
    kind === Object.getPrototypeOf(b) &&
    one.length === other.size &&
    one.every(([name, value]) => other.has(name) && saysSame(value, other.get(name), depth + 1))
  );
}

/**
 * State that is still there at the next visit, and in the other tabs. Until the stored answer has been
 * read `known` is `false` and `value` is `defaultValue`: draw what would jump only once it is known.
 * Without a key it is plain state.
 */
export function useRemembered<T>(
  key: string | undefined,
  options: UseRememberedOptions<T>,
): UseRememberedReturn<T> {
  const { defaultValue, version, days, parse, store = "local", serverValue } = options;

  // A store that is written in the render is another object each time: the first one stays.
  const [place, setPlace] = useState({ key, store });
  let { store: used } = place;
  if (
    place.key !== key ||
    (place.store !== store && (typeof store === "string" || typeof place.store === "string"))
  ) {
    used = store;
    setPlace({ key, store });
  }

  const [own] = useState(memoryCell);
  const cell = useCallback(() => (key ? cellOf(used, key) : own), [key, used, own]);
  const subscribe = useCallback((listener: () => void) => cell().subscribe(listener), [cell]);
  const text = useSyncExternalStore<Text>(
    subscribe,
    () => cell().read(),
    key ? unknownYet : own.read,
  );

  // Kept, so that an object is the same one until something else is stored.
  const [read, setRead] = useState(() => ({
    text,
    version,
    days,
    stored: decodeRemembered(text, { version, days, parse }),
  }));
  let { stored } = read;
  // Object.is, because NaN is never equal to itself and would render without an end.
  if (read.text !== text || !Object.is(read.version, version) || !Object.is(read.days, days)) {
    stored = decodeRemembered(text, { version, days, parse });
    setRead({ text, version, days, stored });
  }

  const known = text !== undefined || serverValue !== undefined;
  const isFromServer = text === undefined && serverValue !== undefined;
  const given = isFromServer ? serverValue : defaultValue;
  // `defaultValue: []` is another list in each render. Handed on as it is, an effect of the app that
  // depends on the value would run after each of them. Not in state: a default that can't be compared,
  // such as a date, would never stop asking for another render.
  const kept = useRef(given);
  // eslint-disable-next-line -- it wants what an earlier render left there
  const same = saysSame(kept.current, given) ? kept.current : given;
  const value = isFromServer || stored === undefined ? same : stored;

  const latest = useRef({ defaultValue, version, days, parse, serverValue });
  const wasKnown = useRef(known);
  // Before all other effects, whose code may call setValue or start a transition.
  useInsertionEffect(() => {
    latest.current = { defaultValue, version, days, parse, serverValue };
    kept.current = same;
  });
  useInsertionEffect(() => {
    if (known && !wasKnown.current && stored !== undefined) restoring();
    wasKnown.current = known;
  }, [known, stored]);

  // What rememberedScript said before the first paint has to stay true.
  useEffect(() => {
    if (!key || text === undefined) return;
    const root = document.documentElement;
    const name = rememberedAttribute(key);
    if (!root.hasAttribute(name)) return;
    if (stored === undefined) root.removeAttribute(name);
    else root.setAttribute(name, attributeText(stored));
  }, [key, text, stored]);

  const setValue = useCallback(
    (next: T | ((last: T) => T)) => {
      const now = latest.current;
      const last = () => {
        const text = cell().read();
        if (text === undefined && now.serverValue !== undefined) return now.serverValue;
        const found = decodeRemembered(text, now);
        return found === undefined ? now.defaultValue : found;
      };
      const value = typeof next === "function" ? (next as (last: T) => T)(last()) : next;
      cell().write(encodeRemembered(value, now.version), now.days);
    },
    [cell],
  );
  const forget = useCallback(() => cell().write(null), [cell]);

  // eslint-disable-next-line -- the value may be the default that an earlier render left there
  return { value, setValue, forget, known };
}
