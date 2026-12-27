"use client";

import { mergeProps } from "@base-ui/react/merge-props";
import { cn } from "cn";
import {
  type ComponentPropsWithoutRef,
  createElement,
  type FocusEvent,
  type FormEvent,
  forwardRef,
  type KeyboardEvent,
  type MouseEvent,
  type RefCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import { flushSync } from "react-dom";
import {
  type DateFieldPart,
  type DateFieldToken,
  dateFieldHint,
  dateFieldNames,
  normalizeDigits,
} from "../lib/date-format.js";
import {
  type DateSegmentParts,
  type DateSegmentProblem,
  type DateSegmentRules,
  type DateSegmentRun,
  dateRules,
  dateSegmentClasses,
  dayHalves,
  directionOf,
  halfBy,
  hasPart,
  limitProblem,
  missingParts,
  monthsBy,
  nextNumber,
  runsOf,
  typedHour,
  wholeYear,
  withPart,
  writeDigits,
  writePart,
} from "../lib/date-segments.js";
import { localTimeZone, type TimeZoneId, toWallTime } from "../lib/time-zone.js";
import { useFormatLocale } from "./use-format-locale.js";
import { useHydrated } from "./use-hydrated.js";
import { useIsomorphicLayoutEffect } from "./use-isomorphic-layout-effect.js";

export interface UseDateSegmentsOptions<Reason extends string = never> {
  /** The parts and the texts between them, from `dateFieldOrder`. */
  parts: readonly DateFieldToken[];
  /** The value, when you keep it yourself: "2026-12-24", "2026-12", "14:30" or "2026-12-24T14:30". `null` is empty. */
  value?: string | null | undefined;
  /** What it starts with. Default empty. */
  defaultValue?: string | null | undefined;
  /**
   * Called with a whole value, with `null` once every part is empty, and with `null` when the focus
   * leaves a value that has lost a part. While it is half typed it is silent.
   */
  onValueChange?: ((value: string | null) => void) | undefined;
  /** The first value allowed. Others can be typed and are a `problem`. */
  min?: string | null | undefined;
  /** The last value allowed. For times it may be before `min`: the night is between them then. */
  max?: string | null | undefined;
  /** What else a value has to be. Return your reason against it, which becomes the `problem`. */
  check?: ((value: string) => Reason | undefined) | undefined;
  /** Called when the focus leaves the parts, or Enter is pressed, and what stands there can't be used. */
  onInvalid?: ((problem: DateSegmentProblem | Reason) => void) | undefined;
  /** How many minutes an arrow key adds. Default 1. */
  step?: number | undefined;
  /** Where the arrow keys begin in empty parts. Default now. */
  startAt?: string | null | undefined;
  /** Default: American English until the page is hydrated, and the reader's own after that. */
  locale?: Intl.LocalesArgument | undefined;
  /** Where it is now, for the arrow keys in empty parts. Default: where the reader is. */
  timeZone?: TimeZoneId | undefined;
  /** Takes the parts out of use. */
  disabled?: boolean | undefined;
  /** The parts can be read, focused and copied but not changed. */
  readOnly?: boolean | undefined;
  /** What a screen reader says of an empty part. Default "Empty". */
  emptyLabel?: string | undefined;
  /** Goes back to `defaultValue`, or to `value`, whenever this number changes: `resets` of useFieldGroup. */
  resets?: number | undefined;
  /** For parts that count otherwise, such as a length of time. Those you leave out stay as for dates. */
  rules?: Partial<DateSegmentRules> | undefined;
}

/** What an `<input>` needs to be one part. */
export interface DateSegmentInputProps {
  ref: RefCallback<HTMLInputElement>;
  type: "text";
  role: "spinbutton";
  inputMode: "numeric" | "none";
  value: string;
  placeholder: string;
  "aria-label": string;
  "aria-valuemin": number;
  "aria-valuemax"?: number | undefined;
  "aria-valuenow"?: number | undefined;
  "aria-valuetext": string;
  "aria-invalid"?: true | undefined;
  "data-date-segment": DateFieldPart;
  autoComplete: "off";
  spellCheck: false;
  disabled: boolean;
  readOnly: boolean;
  onChange: () => void;
  onInput: (event: FormEvent<HTMLInputElement>) => void;
  onKeyDown: (event: KeyboardEvent<HTMLInputElement>) => void;
  onFocus: (event: FocusEvent<HTMLInputElement>) => void;
  onBlur: (event: FocusEvent<HTMLInputElement>) => void;
  onClick: (event: MouseEvent<HTMLInputElement>) => void;
  onPaste: (event: React.ClipboardEvent<HTMLInputElement>) => void;
  onCopy: (event: React.ClipboardEvent<HTMLInputElement>) => void;
  onCut: (event: React.ClipboardEvent<HTMLInputElement>) => void;
}

/** A part to fill in. */
export interface DateSegmentPart {
  type: DateFieldPart;
  /** What it shows: "24". Empty while it isn't filled in. */
  text: string;
  /** What an empty one shows: "dd". */
  placeholder: string;
  min: number;
  max: number;
  /** What a screen reader says: "December". */
  valueText: string;
  /** The widest texts it may show. DateSegment is as wide as they are. */
  room: readonly string[];
  /** Spread it on an `<input>`, or give the whole part to DateSegment. */
  inputProps: DateSegmentInputProps;
}

/** The text between two parts, such as "/". */
export interface DateSegmentText {
  type: "literal";
  text: string;
}

export interface UseDateSegmentsReturn<Reason extends string = never> {
  /** The parts and the texts between them, in the locale's order. */
  segments: (DateSegmentPart | DateSegmentText)[];
  /**
   * The same in one or more pieces, each with its direction: draw each in an element with that `dir`.
   * A line may break between them. In Arabic and Hebrew the hour stays on the left of the minutes.
   */
  runs: DateSegmentRun<DateSegmentPart | DateSegmentText>[];
  /** Which way the locale is written: the `dir` of the element around the runs. */
  dir: "ltr" | "rtl";
  /** The value of what stands in the parts now, `null` while it is empty, half filled or impossible. */
  value: string | null;
  /** Whether every part is empty. */
  isEmpty: boolean;
  /** The parts that aren't filled in. */
  missing: DateFieldPart[];
  /** Why what stands there can't be used. `null` when it can, and when all is empty. */
  problem: DateSegmentProblem | Reason | null;
  /** Whether the problem has been there since the focus left. The parts have `aria-invalid` then. */
  isMarked: boolean;
  /** Puts another value in the parts and calls `onValueChange`. */
  setValue: (value: string | null) => void;
  /** Focuses the first empty part, or the last one. */
  focus: () => void;
  /** For the element around the parts. A press beside them focuses the first empty one. */
  groupProps: {
    "data-date-segments": "";
    onMouseDown: (event: MouseEvent<HTMLElement>) => void;
  };
}

/** What stands in the parts, and how far the owner knows of it. */
interface Held {
  parts: DateSegmentParts;
  /** What is typed but no number yet: "0", or a year of fewer than four digits. */
  texts: { [Part in DateFieldPart]?: string | undefined };
  /** The value the parts came from, or that was last given to the owner. */
  known: string | null;
  /** Whether a part has changed since. */
  changed: boolean;
  marked: boolean;
  resets: number;
  /** Which parts there were when the value was read. */
  shown: string;
}

/** What a bundler puts in: a copied file must compile without Node's types. */
declare const process: { env: { NODE_ENV?: string } };

const warned = new Set<string>();

/** Says once for each value that it can't be shown, and why it isn't simply cut to what fits. */
function warnOfValue(value: string) {
  if (warned.has(value)) return;
  try {
    if (process.env.NODE_ENV === "production") return;
  } catch {
    return;
  }
  warned.add(value);
  const hasZone = /T/i.test(value) && /(Z|[+-]\d\d:?\d\d)$/i.test(value);
  console.error(
    `Glowyx UI: a date or time field can't show ${JSON.stringify(value)}. ${
      hasZone
        ? "It is a moment with a time zone, and its day depends on where the reader is. Convert it first: toWallTime(value, timeZone)."
        : 'It takes "2026-12-24", "2026-12", "14:30" or "2026-12-24T14:30".'
    }`,
  );
}

const isFilled = ({ parts, texts }: Pick<Held, "parts" | "texts">, part: DateFieldPart) =>
  parts[part] !== undefined || Boolean(texts[part]);

/**
 * The engine of a field for a date or a time: each part is a small input of its own, in the order the
 * reader's language writes them. It holds what is half typed and speaks up when there is a value. How
 * it looks is up to you: draw a `DateSegment` for each part.
 */
export function useDateSegments<Reason extends string = never>(
  options: UseDateSegmentsOptions<Reason>,
): UseDateSegmentsReturn<Reason> {
  const { parts: tokens, value: ownValue, defaultValue = null, onValueChange } = options;
  const { min, max, check, onInvalid, step, startAt, resets = 0, timeZone } = options;
  const { disabled = false, readOnly = false, emptyLabel = "Empty" } = options;
  const locale = useFormatLocale(options.locale);
  const rules: DateSegmentRules = {
    ...dateRules({ tokens, locale, min, max, step, startAt }),
    ...options.rules,
  };
  const to12 = hasPart(tokens, "dayPeriod");
  const shown = tokens.flatMap(({ type }) => (type === "literal" ? [] : [type]));

  const hold = (value: string | null): Held => ({
    parts: (value !== null && rules.read(value)) || {},
    texts: {},
    known: value,
    changed: false,
    marked: false,
    resets,
    shown: String(shown),
  });
  const [state, setState] = useState(() => hold(ownValue === undefined ? defaultValue : ownValue));
  let held = state;
  // A value that comes back as it was leaves what is half typed alone.
  if (state.resets !== resets || (ownValue !== undefined && ownValue !== state.known)) {
    held = hold(ownValue !== undefined ? ownValue : defaultValue);
    setState(held);
  } else if (state.shown !== String(shown)) {
    // The value may hold what the new parts show. What is half typed stays as it is.
    held = state.changed
      ? { ...state, shown: String(shown) }
      : { ...hold(state.known), marked: state.marked };
    setState(held);
  }

  // One event may bring several digits, each of which counts on the one before.
  const live = useRef(held);
  useIsomorphicLayoutEffect(() => {
    live.current = held;
  });
  const inputs = useRef(new Map<DateFieldPart, HTMLInputElement>());
  const active = useRef<DateFieldPart | null>(null);
  /** What has been typed into the part since it got the focus. */
  const typed = useRef("");
  /** What an input method has written so far. It says all of it again with each letter. */
  const composed = useRef("");
  /** Whether what was typed before the page woke up is being read. The focus stays where it is then. */
  const isReading = useRef(false);

  const isBad = held.known !== null && rules.read(held.known) === null ? held.known : null;
  useEffect(() => {
    if (isBad !== null) warnOfValue(isBad);
  }, [isBad]);

  const problemOf = (now: Held): DateSegmentProblem | Reason | null => {
    if (!shown.some((part) => isFilled(now, part))) return null;
    if (missingParts(tokens, now.parts).length > 0) return "incomplete";
    const value = rules.write(now.parts);
    if (value === null) return "impossible";
    return limitProblem(tokens, value, min, max) ?? check?.(value) ?? null;
  };

  const update = (change: (now: Held) => Partial<Held>, isLeaving = false) => {
    const last = live.current;
    let next: Held = { ...last, ...change(last) };
    const value = rules.write(next.parts);
    const isEmpty = !shown.some((part) => isFilled(next, part));
    const isGone = value === null && last.known !== null && (isEmpty || isLeaving) && next.changed;
    const speaks = isGone || (value !== null && next.changed && value !== last.known);
    if (speaks) next = { ...next, known: value, changed: false };
    // Once it is put right, the next mistake isn't marked before the focus leaves again.
    if (next.marked && problemOf(next) === null) next = { ...next, marked: false };
    live.current = next;
    setState(next);
    if (speaks) onValueChange?.(value);
  };

  const setPart = (part: DateFieldPart, number: number | undefined, text?: string) =>
    update(({ parts, texts }) => ({
      parts: withPart(tokens, parts, part, number),
      texts: { ...texts, [part]: text },
      changed: true,
    }));

  const setHour = (number: number) => {
    // Nobody writes 0 for noon.
    if (to12 && number === 0) setPart("dayPeriod", 0);
    setPart("hour", typedHour(number, live.current.parts, to12));
  };

  const wallTime = () =>
    // eslint-disable-next-line -- an event asks for the time, not the render
    toWallTime(Date.now(), timeZone ?? localTimeZone(), {
      seconds: true,
    });

  /** The parts around this one, those of another field in the same frame as well. */
  const move = (from: HTMLInputElement, by: 1 | -1) => {
    if (isReading.current) {
      const next = shown[shown.findIndex((part) => inputs.current.get(part) === from) + by];
      if (next) active.current = next;
      typed.current = "";
      return;
    }
    const all = Array.from(
      from
        .closest("[data-date-segments]")
        ?.querySelectorAll<HTMLInputElement>("[data-date-segment]:not(:disabled)") ??
        inputs.current.values(),
    );
    all[all.indexOf(from) + by]?.focus();
  };

  const focus = () => {
    const parts = shown.filter((part) => !inputs.current.get(part)?.disabled);
    const target = parts.find((part) => !isFilled(live.current, part)) ?? parts.at(-1);
    if (target) inputs.current.get(target)?.focus();
  };

  /** The year of "26" and of "00". A zero alone and three digits are none yet. */
  const shortYear = (text = "") =>
    /^(\d\d|[1-9])$/.test(text) ? wholeYear(Number(text), wallTime(), max) : undefined;

  /** What was typed becomes a number when the focus leaves the part: "26" is 2026. */
  const settleText = (part: DateFieldPart) => {
    const text = live.current.texts[part];
    if (!text) return;
    if (part === "hour") setHour(0);
    // Three digits stay for the reader to go on with.
    else if (part !== "year" || text.length < 3 || Number(text) === 0)
      setPart(part, part === "year" ? shortYear(text) : undefined);
  };

  const leave = () => {
    const last = live.current;
    const parts = rules.settle(last.parts);
    const settled = { ...last, parts, changed: last.changed || parts !== last.parts };
    const problem = problemOf(settled);
    update(() => ({ ...settled, marked: problem !== null }), true);
    if (problem) onInvalid?.(problem);
  };

  const typeDigit = (part: DateFieldPart, digit: string) => {
    const most = rules.most(part);
    const longest = String(most).length;
    const text =
      typed.current.length < longest && Number(typed.current + digit) <= most
        ? typed.current + digit
        : digit;
    const number = Number(text);
    const isFull = text.length >= longest;
    // "0" may become 09, and a year needs all its digits.
    const least = part === "year" || part === "month" || part === "day" ? 1 : 0;
    const waits = part === "year" || (part === "hour" && to12 && number === 0);
    if (number < least || (waits && !isFull)) {
      typed.current = isFull ? digit : text;
      setPart(part, undefined, typed.current);
      return;
    }
    typed.current = text;
    if (part === "hour") setHour(number);
    else setPart(part, number);
    const input = inputs.current.get(part);
    if (input && (isFull || (number > 0 && number * 10 > most))) move(input, 1);
  };

  /** Letters name a month or a half of the day. `whole` is all that an input method has written. */
  const typeLetter = (part: DateFieldPart, letter: string, whole?: string): boolean => {
    const input = inputs.current.get(part);
    if (part === "month") {
      const all = [typed.current + letter, letter];
      const found = all.map((letters) => monthsBy(letters, locale)).find((list) => list.length > 0);
      if (!found?.[0]) return false;
      const last = live.current.parts.month;
      // The same letter again is the next month that begins with it.
      const again = typed.current === letter && last !== undefined;
      const next = again ? found.find((month) => month > last) : undefined;
      if (!again)
        typed.current = monthsBy(all[0] ?? "", locale).length > 0 ? (all[0] ?? "") : letter;
      setPart(part, next ?? found[0]);
      if (found.length === 1 && input) move(input, 1);
      return true;
    }
    // In the day or the year a letter is what is left of a month's name: the "p" of "sep".
    if (!to12 || part === "day" || part === "year") return false;
    const isHalf = part === "dayPeriod";
    const half = halfBy(whole ?? (isHalf ? typed.current : "") + letter, locale);
    if (half === undefined) {
      if (isHalf) typed.current += letter;
      return isHalf;
    }
    setPart("dayPeriod", half);
    typed.current = "";
    if (isHalf && input) move(input, 1);
    return true;
  };

  /** What comes from a key, a phone's keyboard or an input method, letter by letter. */
  const typeText = (text: string, whole?: string) => {
    for (const letter of normalizeDigits(text)) {
      const part = active.current;
      if (!part) return;
      if (/\d/.test(letter)) {
        if (part !== "dayPeriod") typeDigit(part, letter);
      } else if (!/\p{L}/u.test(letter) || !typeLetter(part, letter, whole)) {
        // A dot, a slash or the h of "21h30" goes on. When the digits before it already did, it's late.
        const input = inputs.current.get(part);
        const separates = !/\p{L}/u.test(letter) || (part === "hour" && /h/i.test(letter));
        if (typed.current && separates && input) move(input, 1);
      }
    }
  };

  // What somebody typed into a server's page before it woke up. React doesn't know of it, and nobody could go
  // on to the next part by typing: a whole date may stand in the first one.
  const hydrated = useHydrated();
  const isTaken = useRef(false);
  useIsomorphicLayoutEffect(() => {
    // React's strict mode runs this twice.
    if (hydrated || readOnly || isTaken.current) return;
    isTaken.current = true;
    const isFocused = (input?: HTMLInputElement) =>
      input !== undefined && (input.getRootNode() as Document | ShadowRoot).activeElement === input;
    const focused = shown.find((part) => isFocused(inputs.current.get(part))) ?? null;
    let last: DateFieldPart | undefined;
    isReading.current = true;
    for (const part of shown) {
      const { value = "", defaultValue = "" } = inputs.current.get(part) ?? {};
      // A server may call the same half of the day by another name.
      if (value === defaultValue || (part === "dayPeriod" && defaultValue)) continue;
      last = part;
      active.current = part;
      typed.current = "";
      typeText(value);
      if (part !== focused) settleText(active.current);
    }
    isReading.current = false;
    if (last && last === focused) {
      const rest = typed.current;
      if (active.current !== focused) inputs.current.get(active.current as DateFieldPart)?.focus();
      // Its focus forgets it, and the next digit belongs to it.
      typed.current = rest;
      return;
    }
    // Nobody heard that this one got the focus.
    active.current = focused;
    typed.current = "";
    if (last && !focused) leave();
  }, []);

  const paste = (text: string): boolean => {
    const parts = rules.parse(text, live.current.parts, wallTime());
    if (!parts) return false;
    typed.current = "";
    update(() => ({ parts, texts: {}, changed: true }));
    focus();
    return true;
  };

  const erase = (part: DateFieldPart, goesBack: boolean) => {
    typed.current = "";
    const input = inputs.current.get(part);
    if (isFilled(live.current, part)) setPart(part, undefined);
    else if (goesBack && input) move(input, -1);
  };

  const press = (part: DateFieldPart, by: 1 | -1, leap = false) => {
    typed.current = "";
    const { parts, texts } = live.current;
    const last = parts[part] ?? (part === "year" ? shortYear(texts.year) : undefined);
    if (last !== undefined) {
      setPart(part, nextNumber(part, last, rules.limits(part, parts), by, { step, leap }));
      return;
    }
    const first = rules.start(part, wallTime());
    const [least, most] = rules.limits(part, parts);
    // On a clock to 12 an hour of now would be half an answer without its AM or PM.
    if (part === "hour" && to12) {
      if (parts.dayPeriod === undefined) setPart("dayPeriod", first < 12 ? 0 : 1);
      setPart(part, parts.dayPeriod === undefined ? first : (first % 12) + 12 * parts.dayPeriod);
    } else setPart(part, Math.min(Math.max(first, least), most));
  };

  const onKeyDown = (part: DateFieldPart, event: KeyboardEvent<HTMLInputElement>) => {
    const { key, currentTarget: input } = event;
    if (event.defaultPrevented || event.nativeEvent.isComposing) return;
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    if (key === "ArrowLeft" || key === "ArrowRight") {
      const isRtl = getComputedStyle(input).direction === "rtl";
      move(input, (key === "ArrowRight") === isRtl ? -1 : 1);
    } else if (key === "Enter") {
      // The form is sent by this very key, with what it says when the key is through.
      if (!readOnly) {
        flushSync(() => {
          settleText(part);
          leave();
        });
      }
      return;
    } else if (readOnly) {
      return;
    } else if (key === "ArrowUp" || key === "ArrowDown") {
      press(part, key === "ArrowUp" ? 1 : -1);
    } else if (key === "PageUp" || key === "PageDown") {
      press(part, key === "PageUp" ? 1 : -1, true);
    } else if (key === "Home" || key === "End") {
      const [least, most] = rules.limits(part, live.current.parts);
      const isOpen = part === "year" && !(key === "Home" ? min : max);
      typed.current = "";
      // The year 1 and the year 9999 are ends that nobody means.
      if (!isOpen && Number.isFinite(most)) setPart(part, key === "Home" ? least : most);
    } else if (key === "Backspace" || key === "Delete") {
      erase(part, key === "Backspace");
    } else if (Array.from(key).length === 1) {
      typeText(key);
    } else return;
    event.preventDefault();
  };

  // Phones don't say which key it was, so what they write is read here.
  const onInput = (part: DateFieldPart, event: FormEvent<HTMLInputElement>) => {
    const { data, inputType = "", isComposing } = event.nativeEvent as InputEvent;
    if (inputType.startsWith("delete")) {
      composed.current = "";
      erase(part, false);
      return;
    }
    const text = data ?? event.currentTarget.value;
    // A date from the clipboard bar over the keyboard, or one that was said aloud.
    if (Array.from(text).length > 2 && paste(text)) return;
    const isWriting = isComposing || inputType === "insertCompositionText";
    const isLonger = isWriting && composed.current && text.startsWith(composed.current);
    const fresh = isLonger ? text.slice(composed.current.length) : text;
    composed.current = isWriting ? text : "";
    typeText(fresh, isWriting ? text : undefined);
  };

  const copy = (event: React.ClipboardEvent<HTMLInputElement>): boolean => {
    if (rules.write(live.current.parts) === null) return false;
    event.preventDefault();
    const text = segments.map((segment) => segment.text).join("");
    event.clipboardData.setData("text/plain", text);
    return true;
  };

  const attach = (part: DateFieldPart) => (input: HTMLInputElement | null) => {
    if (input) inputs.current.set(part, input);
    else inputs.current.delete(part);
  };

  const names = dateFieldNames(locale);
  const segments = tokens.map((token): DateSegmentPart | DateSegmentText => {
    if (token.type === "literal") return token;
    const { type } = token;
    const number = held.parts[type];
    const placeholder = dateFieldHint(locale, type);
    const pending = held.texts[type];
    const text =
      number === undefined
        ? pending
          ? writeDigits(pending, locale)
          : ""
        : writePart(type, number, locale, to12);
    const valueText = number === undefined ? text || emptyLabel : rules.say(type, held.parts);
    const [least, most] = rules.limits(type, held.parts);
    return {
      type,
      text,
      placeholder,
      min: least,
      max: most,
      valueText,
      room: [
        // Not once it is filled: "mm" is wider than "12", and would leave a gap.
        ...(text ? [] : [placeholder]),
        ...(type === "dayPeriod"
          ? dayHalves(locale)
          : [writeDigits(type === "year" ? "0000" : "00", locale), text]),
      ],
      inputProps: {
        ref: attach(type),
        type: "text",
        role: "spinbutton",
        // AM and PM change by a press. A keyboard that comes up for them would only cover the page.
        inputMode: type === "dayPeriod" ? "none" : "numeric",
        value: text,
        placeholder,
        "aria-label": names[type],
        "aria-valuemin": Math.min(least, number ?? least),
        // Until the focus leaves, a day may be larger than its month, and a year outside its limits.
        ...(Number.isFinite(most) && { "aria-valuemax": Math.max(most, number ?? most) }),
        ...(number !== undefined && { "aria-valuenow": number }),
        "aria-valuetext": valueText,
        ...(held.marked && { "aria-invalid": true }),
        "data-date-segment": type,
        autoComplete: "off",
        spellCheck: false,
        disabled,
        readOnly,
        // All of it is done in onInput, which also hears a digit that was there before.
        onChange: () => {},
        onInput: (event) => onInput(type, event),
        onKeyDown: (event) => onKeyDown(type, event),
        onFocus: (event) => {
          active.current = type;
          typed.current = "";
          composed.current = "";
          event.currentTarget.select();
        },
        onBlur: ({ currentTarget, relatedTarget }) => {
          // Somebody who looks something up in another window comes back to what they were typing.
          const root = currentTarget.getRootNode() as Document | ShadowRoot;
          if (root.activeElement === currentTarget) return;
          active.current = null;
          if (readOnly) return;
          settleText(type);
          if (!Array.from(inputs.current.values()).some((input) => input === relatedTarget))
            leave();
        },
        onClick: (event) => {
          if (type === "dayPeriod" && !readOnly && !disabled) press(type, 1);
          event.currentTarget.select();
        },
        onPaste: (event) => {
          event.preventDefault();
          if (readOnly) return;
          const pasted = event.clipboardData.getData("text/plain").trim();
          // One number belongs in the part it was put in.
          if (/^\p{Nd}{1,2}$/u.test(pasted) || !paste(pasted)) {
            typed.current = "";
            if (/^\p{Nd}{1,4}$/u.test(pasted)) typeText(pasted);
          }
        },
        onCopy: copy,
        onCut: (event) => {
          if (!copy(event) || readOnly) return;
          update(() => ({ parts: {}, texts: {}, changed: true }));
        },
      },
    };
  });

  return {
    segments,
    runs: runsOf(segments, locale),
    dir: directionOf(locale),
    value: rules.write(held.parts),
    isEmpty: !shown.some((part) => isFilled(held, part)),
    missing: missingParts(tokens, held.parts),
    problem: problemOf(held),
    isMarked: held.marked,
    setValue: (value) => {
      const { known, changed } = live.current;
      const next = hold(value);
      live.current = next;
      setState(next);
      if (value !== known || changed) onValueChange?.(value);
    },
    focus,
    groupProps: {
      "data-date-segments": "",
      onMouseDown: (event) => {
        const target = event.target as Element;
        // React brings the presses in a popup here too, wherever it stands in the page.
        if (event.button !== 0 || !event.currentTarget.contains(target)) return;
        if (target.closest("a, button, input, select, textarea, label")) return;
        // Else the press would take the focus away again.
        event.preventDefault();
        const { activeElement } = event.currentTarget.getRootNode() as Document | ShadowRoot;
        if (!event.currentTarget.contains(activeElement)) focus();
      },
    },
  };
}

type PartProps = Omit<ComponentPropsWithoutRef<"input">, "className" | "style">;

export interface DateSegmentProps extends PartProps {
  /** One of the parts that `useDateSegments` returns. */
  segment: DateSegmentPart;
  className?: string | undefined;
  style?: React.CSSProperties | undefined;
}

/**
 * One part of a date or a time: an input as wide as the widest text it may show. `className`, `style`
 * and `ref` go to the box around it, which has the focus inside (`focus-within:`) and `data-empty`
 * while there is nothing in it. Every other prop goes to the input.
 */
export const DateSegment = forwardRef<HTMLSpanElement, DateSegmentProps>(function DateSegment(
  { segment, className, style, ...props },
  ref,
) {
  const { type, text, room, inputProps } = segment;
  return createElement(
    "span",
    {
      ref,
      "data-slot": "date-segment",
      "data-type": type,
      ...(!text && { "data-empty": "" }),
      className: cn(dateSegmentClasses.part, className),
      style,
    },
    ...room.map((widest, i) =>
      createElement(
        "span",
        {
          key: `${i} ${widest}`,
          "data-slot": "date-segment-room",
          "aria-hidden": true,
          className: dateSegmentClasses.room,
          // A server and a browser can know a language's AM by two names.
          suppressHydrationWarning: true,
        },
        widest,
      ),
    ),
    createElement("input", {
      ...mergeProps<"input">(inputProps, props),
      ref: inputProps.ref,
      key: "input",
      "data-slot": "date-segment-input",
      className: dateSegmentClasses.input,
      suppressHydrationWarning: true,
    }),
  );
});

export type DateSegmentLiteralProps = ComponentPropsWithoutRef<"span">;

/** The text between two parts. Screen readers pass it by. */
export const DateSegmentLiteral = forwardRef<HTMLSpanElement, DateSegmentLiteralProps>(
  function DateSegmentLiteral({ className, ...props }, ref) {
    return createElement("span", {
      ref,
      "data-slot": "date-segment-literal",
      "aria-hidden": true,
      suppressHydrationWarning: true,
      className: cn(dateSegmentClasses.literal, className),
      ...props,
    });
  },
);
