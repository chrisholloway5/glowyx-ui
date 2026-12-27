"use client";

import { type RefObject, useCallback } from "react";
import { tabbableIn } from "../lib/tabbable.js";
import { useAttach } from "./use-attach.js";
import { useStableCallback } from "./use-stable-callback.js";

export interface UseEnterToNextOptions {
  /**
   * What Enter does in the last field: `"submit"` sends the form as its button does, `"first"` begins
   * again at the first field, and `"stay"` does nothing. Default `"submit"`.
   */
  last?: "submit" | "first" | "stay" | undefined;
  /** Called for Enter in the last field, instead of `last`. */
  onLast?: ((event: KeyboardEvent) => void) | undefined;
  /** Whether Enter goes on. Default `true`. */
  enabled?: boolean | undefined;
}

/** What Enter goes to: all that takes a value, and no button or link. */
const fields = [
  "input:not([type=submit],[type=button],[type=reset],[type=image])",
  "select",
  "textarea",
  "[contenteditable]:not([contenteditable=false])",
  ...["checkbox", "combobox", "radio", "slider", "spinbutton", "switch", "textbox"].map(
    (role) => `[role=${role}]`,
  ),
].join();

/** What needs Enter itself, for a new line or to open the files. */
const keepers =
  "textarea,[contenteditable]:not([contenteditable=false]),[aria-multiline=true],[type=file]";

/** Enter does nothing to these, but some of them send the form with it, and before this hook is asked. */
const marks = "[role=checkbox],[role=radio],[role=switch]";

/**
 * Whether Enter would take an entry out of an open list. Where people may write what they like, the list
 * is open without one that is marked, and the browser would send the form.
 */
const isChoosing = (target: Element) =>
  Boolean(target.getAttribute("aria-activedescendant")) ||
  target.matches("[aria-expanded=true]:not(input)");

/** Sends the form as Enter does without this hook: by its first button, if that isn't disabled. */
function send(form: HTMLFormElement | null | undefined) {
  const button = [...(form?.elements ?? [])].find((element) =>
    /^(submit|image)$/.test((element as HTMLButtonElement).type),
  ) as HTMLButtonElement | undefined;
  if (!button?.disabled) form?.requestSubmit(button);
}

/**
 * Lets Enter go to the next field and Shift+Enter to the one before, as Tab does, for people who enter
 * numbers all day with one hand. `ref` is a form or anything else with fields in it.
 *
 * Enter keeps its own work in a text of several lines, in a list with a marked entry, in a button, and
 * wherever a field has answered it itself with `preventDefault`. A checkbox, a radio button and a switch have none.
 */
export function useEnterToNext(
  ref: RefObject<HTMLElement | null>,
  { last = "submit", onLast, enabled = true }: UseEnterToNextOptions = {},
): void {
  const answer = useStableCallback((event: KeyboardEvent, box: HTMLElement) => {
    const target = event.target as HTMLInputElement;
    if (!box.contains(target) || !target.matches(fields) || target.matches(keepers)) return;
    const all = tabbableIn(box).filter((element) => element.matches(fields));
    // Of radio buttons with one name Tab reaches one, which may be another than this.
    const isHere = (element: HTMLElement) =>
      element === target ||
      (target.type === "radio" &&
        (element as HTMLInputElement).type === "radio" &&
        (element as HTMLInputElement).name === target.name);
    const at = all.findIndex(isHere);
    if (at < 0) return;
    event.preventDefault();
    // Held down, it would run through the form and send it.
    if (event.repeat) return;
    let next = all[at + (event.shiftKey ? -1 : 1)];
    if (!next && !event.shiftKey) {
      if (onLast) onLast(event);
      else if (last === "first") next = all[0];
      else if (last === "submit") send(target.form ?? target.closest("form"));
    }
    next?.focus();
    // As Tab leaves it, so that typing writes over what was there.
    if (next?.matches("input")) (next as HTMLInputElement).select();
  });

  const attach = useCallback(
    (box: HTMLElement) => {
      if (!enabled) return;
      let wasChoosing = false;
      let isMark = false;
      const isPlainEnter = (event: KeyboardEvent) =>
        event.key === "Enter" && !(event.ctrlKey || event.altKey || event.metaKey);
      const before = (event: KeyboardEvent) => {
        const target = event.target as Element;
        wasChoosing = isChoosing(target);
        isMark = isPlainEnter(event) && box.contains(target) && target.matches(marks);
        if (isMark) event.preventDefault();
      };
      const onKeyDown = (event: KeyboardEvent) => {
        if (!isPlainEnter(event)) return;
        // 229: Safari, with the Enter that ends a Japanese word.
        if ((event.defaultPrevented && !isMark) || event.isComposing || event.keyCode === 229)
          return;
        // The list may have closed over this very key.
        if (!wasChoosing) answer(event, box);
      };
      // On the document, as React's own handlers of the fields run only after those of the box.
      const root = box.getRootNode();
      const page = root instanceof ShadowRoot ? root : box.ownerDocument;
      page.addEventListener("keydown", before as EventListener, true);
      page.addEventListener("keydown", onKeyDown as EventListener);
      return () => {
        page.removeEventListener("keydown", before as EventListener, true);
        page.removeEventListener("keydown", onKeyDown as EventListener);
      };
    },
    [enabled, answer],
  );
  useAttach(ref, attach);
}
