"use client";

import {
  type ChangeEvent,
  type ChangeEventHandler,
  type CompositionEventHandler,
  type FocusEventHandler,
  type RefCallback,
  useReducer,
  useRef,
  useState,
} from "react";
import { useFormReset, useResetValue } from "./use-form-reset.js";
import { useIsomorphicLayoutEffect } from "./use-isomorphic-layout-effect.js";

export interface UseTextFormatOptions {
  /** The value without its format, when you keep it yourself. */
  value?: string | undefined;
  /** The value to begin with, and after a reset of the form. Default `""`. */
  defaultValue?: string | undefined;
  /** Called with the new value, without its format, whenever people change it. */
  onValueChange?: ((value: string) => void) | undefined;
  /** Writes a value as people should see it. */
  format: (value: string) => string;
  /**
   * Reads the value out of what was typed or pasted: here it can refuse a character, or cut what is
   * too long. Default: every character that `isRaw` takes.
   */
  parse?: ((text: string) => string) | undefined;
  /**
   * Whether a character belongs to the value, and not only to its format. The caret is kept by
   * counting these. Default: letters and digits.
   */
  isRaw?: ((char: string) => boolean) | undefined;
  /**
   * Formats with each character, or once the focus leaves. The value changes with each character
   * either way. Default `"input"`.
   */
  when?: "input" | "blur" | undefined;
}

/** Spread it on an Input or a plain `<input>`. */
export interface UseTextFormatReturn {
  /** The formatted text. */
  value: string;
  ref: RefCallback<HTMLInputElement>;
  onChange: ChangeEventHandler<HTMLInputElement>;
  onCompositionStart: CompositionEventHandler<HTMLInputElement>;
  onCompositionEnd: CompositionEventHandler<HTMLInputElement>;
  onBlur: FocusEventHandler<HTMLInputElement>;
}

const isLetterOrDigit = (char: string) => /[\p{L}\p{Nd}]/u.test(char);

/** The place after the `count`-th character of the value, or before the first one. */
function placeOf(text: string, count: number, isRaw: (char: string) => boolean): number {
  let place = 0;
  let passed = 0;
  let last: number | undefined;
  for (const char of text) {
    if (isRaw(char)) {
      if (count === 0) return place;
      passed++;
      last = place + char.length;
    }
    place += char.length;
    if (count > 0 && passed === count) return place;
  }
  // The format left some out, such as a zero in front: not behind the unit it puts at the end.
  return last ?? place;
}

/** Takes out the character of the value that is next to `caret`, before or after it. */
function without(text: string, caret: number, after: boolean, isRaw: (char: string) => boolean) {
  const [head, tail] = [[...text.slice(0, caret)], [...text.slice(caret)]];
  const side = after ? tail : head;
  const at = after ? side.findIndex(isRaw) : side.map(isRaw).lastIndexOf(true);
  if (at < 0) return undefined;
  side.splice(at, 1);
  return { text: [...head, ...tail].join(""), caret: head.join("").length };
}

/**
 * Formats a text while it is typed, such as a number in groups of four, and leaves the caret where
 * people work. The value is kept without its format.
 *
 * An input method is left alone until it has finished a word. A Backspace that meets a separator
 * takes the character before it too.
 */
export function useTextFormat({
  value,
  defaultValue = "",
  onValueChange,
  format,
  isRaw = isLetterOrDigit,
  parse = (text) => [...text].filter(isRaw).join(""),
  when = "input",
}: UseTextFormatOptions): UseTextFormatReturn {
  const element = useRef<HTMLInputElement>(null);
  const { key, ref } = useFormReset(element);
  const [raw, setRaw] = useResetValue(key, value, defaultValue);
  // What stands there for now: a word that an input method is still working on, or a text that is
  // formatted later. It holds only for the value it was typed for.
  const [draft, setDraft] = useState<{ text: string; raw: string } | null>(null);
  const [, renderAgain] = useReducer((count: number) => count + 1, 0);
  const composing = useRef(false);
  // Where the caret goes once the new text is there: by the characters of the value before it, or
  // back to its old place if the text is the one from before.
  const caret = useRef<{ from: string; back: number; count: number } | null>(null);

  const shown = draft && draft.raw === raw ? draft.text : format(raw);

  // After each render, as a parent that refuses a value may render with the same one.
  useIsomorphicLayoutEffect(() => {
    const move = caret.current;
    const input = element.current;
    caret.current = null;
    if (!move || !input) return;
    // React puts a refused text right later than this, which would take the caret to the end.
    if (input.value !== shown) input.value = shown;
    // Without the focus there is no caret, and Safari would take the focus for it.
    if ((input.getRootNode() as Document | ShadowRoot).activeElement !== input) return;
    const place = shown === move.from ? move.back : placeOf(shown, move.count, isRaw);
    input.setSelectionRange(place, place);
  });

  const take = (input: HTMLInputElement, inputType = "") => {
    let text = input.value;
    // Kinds such as `email` have none.
    let at = input.selectionStart;
    let next = parse(text);
    const isForward = /^delete.*Forward$/.test(inputType);
    const isBackward = /^delete.*Backward$/.test(inputType);
    if (at !== null) {
      const back = isForward ? at : shown.length - (text.length - at);
      // Only a separator went, and it would come straight back.
      if (
        when === "input" &&
        (isForward || isBackward) &&
        next === raw &&
        text.length < shown.length
      ) {
        const rest = without(text, at, isForward, isRaw);
        if (rest) {
          text = rest.text;
          at = rest.caret;
          next = parse(text);
        }
      }
      const count = [...text.slice(0, at)].filter(isRaw).length;
      if (when === "input") {
        caret.current = { from: shown, back: Math.min(Math.max(back, 0), shown.length), count };
      }
    }
    setDraft(when === "blur" ? { text, raw: next } : null);
    if (next !== raw) {
      setRaw(next);
      onValueChange?.(next);
    }
    renderAgain();
  };

  return {
    value: shown,
    ref,
    onChange: (event: ChangeEvent<HTMLInputElement>) => {
      const input = event.currentTarget;
      if (composing.current) setDraft({ text: input.value, raw });
      else take(input, (event.nativeEvent as InputEvent).inputType);
    },
    onCompositionStart: () => {
      composing.current = true;
    },
    onCompositionEnd: (event) => {
      composing.current = false;
      take(event.currentTarget);
    },
    onBlur: (event) => {
      // A browser may take the focus away in the middle of a word and not say that it ended.
      if (composing.current) {
        composing.current = false;
        take(event.currentTarget);
      }
      setDraft(null);
    },
  };
}
