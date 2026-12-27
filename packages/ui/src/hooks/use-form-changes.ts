"use client";

import { type RefObject, useCallback, useEffect, useRef, useState } from "react";
import {
  changedIn,
  type FormSnapshot,
  restoreFormSnapshot,
  snapshotOf,
  takeFormSnapshot,
} from "../lib/form-changes.js";
import { useAttach } from "./use-attach.js";
import { useStableCallback } from "./use-stable-callback.js";

export interface UseFormChangesOptions {
  /** Called when a name comes or goes, with all of them. */
  onChange?: ((changed: readonly string[]) => void) | undefined;
}

export interface UseFormChangesReturn {
  /** The names of the fields that differ from what is saved, in the order of the form. */
  changed: readonly string[];
  /** Whether any field differs. */
  isChanged: boolean;
  /**
   * What stands in the form now is what is saved. With the `FormData` that you sent, that is: what
   * people have typed since then stays a change.
   */
  keep: (sent?: FormData) => void;
  /** Puts all fields back to what is saved, as if somebody had typed it. */
  restore: () => void;
}

/** One form, from when it was first seen. */
interface Followed {
  form: HTMLFormElement;
  saved: FormSnapshot;
  /** Of all fields it has had. */
  names: Set<string>;
  /** Whether anybody has used it since. */
  isTouched: boolean;
  changed: readonly string[];
}

const events = ["input", "change", "click", "keyup", "reset"];
const none: readonly string[] = [];

/**
 * Tells which fields of a form differ from what is saved, without a library for forms: for a button
 * that saves only when there is something to save, a mark on a field, or a warning before leaving.
 *
 * What stands in the form when it is first seen is what is saved. A value that is typed back is no
 * change any more. The fields need a `name`, and may be controlled or not.
 */
export function useFormChanges(
  ref: RefObject<HTMLFormElement | null>,
  { onChange }: UseFormChangesOptions = {},
): UseFormChangesReturn {
  const [changed, setChanged] = useState(none);
  const followed = useRef<Followed | null>(null);
  const told = useRef(none);

  const tell = useStableCallback((next: readonly string[]) => {
    const last = told.current;
    if (next.length === last.length && next.every((name, index) => name === last[index])) return;
    told.current = next;
    setChanged(next);
    onChange?.(next);
  });

  /** Compares now. */
  const look = useStableCallback(() => {
    const state = followed.current;
    if (!state) return;
    const now = takeFormSnapshot(state.form);
    for (const name of now.keys()) state.names.add(name);
    if (!state.isTouched) {
      // Some fields write their value only after the first paint, or were out of use.
      const late = [...now].filter(([name]) => !state.saved.has(name));
      if (late.length > 0) state.saved = new Map([...state.saved, ...late]);
    }
    state.changed = changedIn(state.form, state.saved, state.changed, now);
    tell(state.changed);
  });

  const isGone = useRef(false);
  // Before useAttach, whose clean-up asks for it.
  useEffect(() => {
    isGone.current = false;
    return () => {
      isGone.current = true;
    };
  }, []);

  const follow = useCallback(
    (form: HTMLFormElement) => {
      // The same one comes back after React has hidden it for a while, with what was typed.
      if (followed.current?.form !== form) {
        followed.current = {
          form,
          saved: takeFormSnapshot(form),
          names: new Set(),
          isTouched: false,
          changed: none,
        };
      }
      let timer: ReturnType<typeof setTimeout> | undefined;
      // After the event: a reset, React and a hidden input write only then.
      const lookSoon = () => {
        clearTimeout(timer);
        timer = setTimeout(look, 0);
      };
      const onEvent = ({ target, type }: Event) => {
        const state = followed.current;
        const isOwn = form.contains(target as Node) || (target as HTMLInputElement).form === form;
        // A button anywhere on the page may add a row.
        if (state && (isOwn || type === "click")) state.isTouched = true;
        // A field that is out of use goes back as well.
        if (state && isOwn && type === "reset") state.changed = none;
        lookSoon();
      };
      // On the page: the popup of a Select isn't in the form, nor is a field that names it by its id.
      const page = form.ownerDocument;
      for (const type of events) page.addEventListener(type, onEvent, true);
      // Rows that come and go, and values that code writes.
      const observer = new MutationObserver(lookSoon);
      observer.observe(form, {
        childList: true,
        subtree: true,
        attributes: true,
        attributeFilter: ["value", "checked", "name", "disabled"],
      });
      lookSoon();
      return () => {
        clearTimeout(timer);
        observer.disconnect();
        for (const type of events) page.removeEventListener(type, onEvent, true);
        // The form was taken out of the page, or another one has come.
        if (!isGone.current) tell(none);
      };
    },
    [look, tell],
  );
  useAttach(ref, follow);

  const keep = useCallback(
    (sent?: FormData) => {
      const form = ref.current;
      if (!form) return;
      const now = takeFormSnapshot(form);
      const names = new Set([...(followed.current?.names ?? []), ...now.keys()]);
      // The pressed button sends its name too, and the app may add what it likes. No field has that.
      const saved =
        sent instanceof FormData
          ? new Map([...snapshotOf(sent)].filter(([name]) => names.has(name)))
          : now;
      followed.current = { form, saved, names, isTouched: false, changed: none };
      look();
    },
    [ref, look],
  );

  const restore = useCallback(() => {
    const state = followed.current;
    if (!state) return;
    restoreFormSnapshot(state.form, state.saved);
    look();
  }, [look]);

  return { changed, isChanged: changed.length > 0, keep, restore };
}
