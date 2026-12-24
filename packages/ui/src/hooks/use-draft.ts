"use client";

import { useCallback, useEffect, useInsertionEffect, useMemo, useRef, useState } from "react";
import { decodeRemembered, encodeRemembered } from "../lib/remembered.js";

/** A draft that was found. */
export interface DraftInfo<Values = unknown> {
  /** The form's values with the draft's over them. What was left out of the draft is as the form has it. */
  values: Values;
  /** When it was stored, in milliseconds as `Date.now()` counts them. */
  savedAt: number;
}

export interface UseDraftOptions<Values extends object> {
  /**
   * Names the draft: the form, and the record it is about, such as `"order-1042"`. `undefined` while
   * the form's own values are still loading: nothing is read or stored.
   */
  key: string | undefined;
  /** What the form holds now. Plain data, as JSON has it. Files are left out. */
  values: Values;
  /** Raise it when the form's fields change: a draft of another version is thrown away. Default 1. */
  version?: string | number | undefined;
  /** An older draft is thrown away. Default 14. */
  maxAgeDays?: number | undefined;
  /** What must never be stored, such as a password or the number of a card. */
  omit?: readonly (keyof Values)[] | undefined;
  /** `"local"` keeps it after the browser was closed, `"session"` until the tab is. Default `"local"`. */
  store?: "local" | "session" | undefined;
  /** How long after the last change it is stored, in milliseconds. Default 800. */
  wait?: number | undefined;
}

export interface UseDraftReturn<Values> {
  /** The draft of an earlier visit, or of another tab, until it is answered. */
  found: DraftInfo<Values> | null;
  /** Takes the offer: gives the values to put into the form. */
  restore: () => Values;
  /** Turns the offer down and removes that draft. */
  discard: () => void;
  /** Removes the draft, once the form was sent. What is changed afterwards is a new draft. */
  clear: () => void;
  /** When the form was last stored, in milliseconds. `null` when it isn't: never say then that it is. */
  savedAt: number | null;
}

const nameOf = (key: string) => `glowyx-draft-${key}`;

/** The browser's store, or `undefined` where it is forbidden. */
function storeOf(name: "local" | "session"): Storage | undefined {
  try {
    return name === "local" ? localStorage : sessionStorage;
  } catch {
    return undefined;
  }
}

function remove(name: "local" | "session", key: string) {
  try {
    storeOf(name)?.removeItem(nameOf(key));
  } catch {
    // It can't hold anything, either.
  }
}

/** A file would come back as an empty object, which a form takes for a file. */
const isFile = (value: unknown) =>
  (typeof Blob !== "undefined" && value instanceof Blob) ||
  (typeof FileList !== "undefined" && value instanceof FileList);

/** The values as they are stored, or `undefined` when JSON can't hold them. */
function textOf(values: object, omit: readonly PropertyKey[] = []): string | undefined {
  const kept = Object.fromEntries(Object.entries(values).filter(([name]) => !omit.includes(name)));
  try {
    return JSON.stringify(kept, (_, value) => {
      if (isFile(value)) return undefined;
      return Array.isArray(value) ? value.filter((each) => !isFile(each)) : value;
    });
  } catch {
    return undefined;
  }
}

interface Stored {
  text: string;
  values: object;
  savedAt: number;
}

function readStore(name: "local" | "session", key: string, version: string | number, days: number) {
  let text: string | null | undefined;
  try {
    text = storeOf(name)?.getItem(nameOf(key));
  } catch {
    // Forbidden: as if nothing were there.
  }
  if (!text) return null;
  const values = decodeRemembered(text, {
    version,
    days,
    parse: (raw) =>
      raw !== null && typeof raw === "object" && !Array.isArray(raw) ? raw : undefined,
  });
  if (values) {
    const { at } = JSON.parse(text) as { at: number };
    return { text: JSON.stringify(values), values, savedAt: at } satisfies Stored;
  }
  remove(name, key);
  return null;
}

/** The forms on the page, so that `clearDraft` also ends what they were about to store. */
const forms = new Map<string, Set<() => void>>();

/**
 * Removes a draft from anywhere, in both stores: after signing out, or where a form is sent by other
 * means. A form that is still open doesn't store the same values again.
 */
export function clearDraft(key: string): void {
  for (const clear of forms.get(key) ?? []) clear();
  remove("local", key);
  remove("session", key);
}

/**
 * Keeps a half-filled form on the device, and offers it after a reload. It never fills in anything by
 * itself: show what it `found`, and let people choose between `restore` and `discard`.
 */
export function useDraft<Values extends object>(
  options: UseDraftOptions<Values>,
): UseDraftReturn<Values> {
  const { key, values, version = 1, maxAgeDays = 14, omit, store = "local", wait = 800 } = options;
  const [stored, setStored] = useState<Stored | null>(null);
  const [savedAt, setSavedAt] = useState<number | null>(null);

  const latest = useRef({ values, version, maxAgeDays, omit, wait, stored });
  useInsertionEffect(() => {
    latest.current = { values, version, maxAgeDays, omit, wait, stored };
  });

  /** What the effects and the answers share for one key in one store. */
  const form = useRef<{ save: () => void; clear: () => void; discard: () => void } | null>(null);

  useEffect(() => {
    // An offer for another record must not stay while this one is loading.
    // eslint-disable-next-line -- only an effect knows it
    setStored(null);
    setSavedAt(null);
    if (key === undefined) return;
    const now = () => textOf(latest.current.values, latest.current.omit);
    /** The form as it was opened, and as it was when it was last sent: neither is worth a draft. */
    const first = now();
    let sent = first;
    /** What was last stored, or given up. */
    let settled = first;
    /** The form at its last render with this key. By the time it is left, `latest` is another record's. */
    let seen = first;
    /** Whether the draft in the store is this form's own, and not one that waits for an answer. */
    let own = false;
    let timer: ReturnType<typeof setTimeout> | undefined;

    const read = () => {
      const { version, maxAgeDays } = latest.current;
      const found = readStore(store, key, version, maxAgeDays);
      if (found && found.text === first) {
        remove(store, key);
        return null;
      }
      return found;
    };
    const write = () => {
      clearTimeout(timer);
      timer = undefined;
      const text = seen;
      if (text === undefined || text === settled) return;
      settled = text;
      if (text === first || text === sent) {
        // Everything was taken back. An offer that waits for its answer stays.
        if (own) remove(store, key);
        own = false;
        setSavedAt(null);
        return;
      }
      try {
        const place = storeOf(store);
        if (!place) return;
        const { version } = latest.current;
        place.setItem(nameOf(key), encodeRemembered(JSON.parse(text), version));
        own = true;
        setSavedAt(Date.now());
      } catch {
        // Full: what was stored before is still there, and savedAt still says when.
      }
    };
    const clear = () => {
      clearTimeout(timer);
      timer = undefined;
      sent = now();
      settled = sent;
      seen = sent;
      own = false;
      remove(store, key);
      setStored(null);
      setSavedAt(null);
    };

    form.current = {
      save: () => {
        const text = now();
        // A render that changed nothing doesn't put it off.
        if (text === seen) return;
        seen = text;
        clearTimeout(timer);
        timer = setTimeout(write, latest.current.wait);
      },
      clear,
      discard: () => {
        if (!own) remove(store, key);
        setStored(null);
      },
    };
    setStored(read());

    const onHide = () => {
      if (document.visibilityState === "hidden") write();
    };
    const onStorage = (event: StorageEvent) => {
      // A key of null: everything was removed.
      if (event.key !== null && event.key !== nameOf(key)) return;
      if (event.storageArea !== null && event.storageArea !== storeOf(store)) return;
      own = false;
      setSavedAt(null);
      setStored(read());
    };
    const ofKey = forms.get(key) ?? new Set();
    forms.set(key, ofKey.add(clear));
    window.addEventListener("pagehide", write);
    document.addEventListener("visibilitychange", onHide);
    window.addEventListener("storage", onStorage);
    return () => {
      // Within an app nothing else tells that the form is left.
      write();
      form.current = null;
      ofKey.delete(clear);
      if (ofKey.size === 0) forms.delete(key);
      window.removeEventListener("pagehide", write);
      document.removeEventListener("visibilitychange", onHide);
      window.removeEventListener("storage", onStorage);
    };
  }, [key, store]);

  // Nearly every render of a form is a change, and `values` may be a new object without one.
  useEffect(() => form.current?.save());

  const restore = useCallback(() => {
    const { stored, values } = latest.current;
    if (!stored) return values;
    setStored(null);
    // It is still in the store, until the next change.
    setSavedAt((last) => last ?? stored.savedAt);
    return { ...values, ...stored.values };
  }, []);
  const discard = useCallback(() => form.current?.discard(), []);
  const clear = useCallback(() => form.current?.clear(), []);

  const found = useMemo(
    () => stored && { values: { ...values, ...stored.values }, savedAt: stored.savedAt },
    [stored, values],
  );
  return { found, restore, discard, clear, savedAt };
}
