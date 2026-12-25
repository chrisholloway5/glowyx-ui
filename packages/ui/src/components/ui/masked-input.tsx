"use client";

import { Field as BaseField } from "@base-ui/react/field";
import { mergeProps } from "@base-ui/react/merge-props";
import { cn } from "cn";
import {
  type ComponentPropsWithoutRef,
  forwardRef,
  type ReactNode,
  useEffect,
  useMemo,
  useReducer,
  useRef,
  useState,
} from "react";
import { useAnnounce } from "../../hooks/use-announce.js";
import { useFormReset, useResetValue } from "../../hooks/use-form-reset.js";
import { useIsomorphicLayoutEffect } from "../../hooks/use-isomorphic-layout-effect.js";
import { useMergedRefs } from "../../hooks/use-merged-refs.js";
import { asciiDigits } from "../../lib/decimal-text.js";
import type { FieldSize } from "../../lib/field-styles.js";
import type { FieldVariant } from "../../lib/field-variants.js";
import {
  applyMask,
  caretAfter,
  isMaskComplete,
  type Mask,
  type MaskPattern,
  unmask,
} from "../../lib/text-mask.js";
import { FormValue } from "./form-value.js";
import { InputGroup, InputGroupInput, type InputGroupInputProps } from "./input-group.js";

/** What is known of a masked text beside its value. */
export interface MaskedInputDetails {
  /** The text as it stands in the field: "DE89 3704". */
  text: string;
  /** Whether nothing is missing. An empty field isn't complete. */
  complete: boolean;
}

/** What fits at the caret. `"other"` when it is a certain letter or digit, `"nothing"` when all is there. */
export type MaskedInputExpected = "digit" | "letter" | "other" | "nothing";

export interface MaskedInputOwnProps {
  /**
   * The shape: `0` takes a digit, `a` a letter, `*` either, `[ ]` holds an end that may be missing. A
   * function gets what was typed so far and returns the pattern for it. `masks` has ready ones.
   */
  mask: Mask;
  /** The letters and digits without separators, when you keep them yourself. */
  value?: string | undefined;
  /** The value at the start, and after a reset of the form. Default `""`. */
  defaultValue?: string | undefined;
  /** Runs at each change, with the letters and digits alone. */
  onValueChange?: ((value: string, details: MaskedInputDetails) => void) | undefined;
  /**
   * Shows what is missing as faint text that isn't in the value: `"rest"` once people have begun,
   * `"full"` in an empty field too, where it takes the place of the placeholder. Default `"none"`.
   */
  guide?: "none" | "rest" | "full" | undefined;
  /** What a form gets: the letters and digits alone, or the text with its separators. Default `"raw"`. */
  submit?: "raw" | "text" | undefined;
  /** Makes capitals of what is typed. Default `false`. */
  uppercase?: boolean | undefined;
  /** The height and the text, as Button's: 32, 40 or 44px high. Default `"md"`. */
  size?: FieldSize | undefined;
  /** The look: a border, a soft fill, or neither until it has the focus. Default `"outline"`, or what a `FieldVariantProvider` around it says. */
  variant?: FieldVariant | undefined;
  /** The message when something is missing, for a FieldError and for the browser. Default "This isn't complete yet." */
  incompleteLabel?: string | undefined;
  /** Read once three characters in a row didn't fit. Default: "Only a digit fits here", and the like. */
  refusedLabel?: ((expected: MaskedInputExpected) => string) | undefined;
  /** An InputGroupAddon before or after the text, such as an icon. */
  children?: ReactNode | undefined;
  /** Styles the frame around the input. */
  className?: string | undefined;
}

/** Every attribute of an input but those that the mask decides. */
export type MaskedInputProps = Omit<
  ComponentPropsWithoutRef<"input">,
  "type" | "pattern" | "maxLength" | "minLength" | keyof MaskedInputOwnProps
> &
  MaskedInputOwnProps;

const refusals: Record<MaskedInputExpected, string> = {
  digit: "Only a digit fits here",
  letter: "Only a letter fits here",
  other: "This character doesn't fit here",
  nothing: "Nothing more fits here",
};

const lettersAndDigits = (text: string) =>
  asciiDigits(text.normalize("NFC")).replace(/[^\p{L}\p{Nd}]/gu, "");

const fits = (mask: Mask, raw: string) => applyMask(mask, raw).refused === 0;

/** The pattern with every place open to a letter or a digit. */
const loosened = (pattern: string) =>
  pattern.replace(/\\[\s\S]|[0a]/gu, (match) => (match.length > 1 ? match : "*"));

/**
 * Somebody who takes away the first letter of "DE89" to write another leaves "E89", which fits no
 * more. It keeps its place in the field, since refusing the rest would empty it.
 */
function loose(mask: Mask): MaskPattern {
  const pattern = typeof mask === "object" ? mask.pattern : mask;
  return typeof pattern === "string" ? loosened(pattern) : (raw) => loosened(pattern(raw));
}

function textOf(mask: Mask, raw: string): string {
  const strict = applyMask(mask, raw);
  if (strict.refused === 0) return strict.text;
  const { text, raw: shaped } = applyMask(loose(mask), raw);
  return text + raw.slice(shaped.length);
}

/** How many characters of the value stand before a place in its text. */
function countBefore(mask: Mask, text: string, raw: string, place: number): number {
  let count = raw.length;
  while (count > 0 && caretAfter(text, count, mask) > place) count--;
  return count;
}

/** All that may stand in a place: the likely ones first. */
const samples = [..."0Aa123456789BCDEFGHIJKLMNOPQRSTUVWXYZbcdefghijklmnopqrstuvwxyz"];

/** The text with a line for each character that is missing. */
function guideOf(mask: Mask, raw: string): string {
  if (!fits(mask, raw)) return "";
  let filled = raw;
  while (!isMaskComplete(mask, filled)) {
    const next = samples.find((char) => fits(mask, filled + char));
    if (next === undefined) break;
    filled += next;
  }
  const text = textOf(mask, filled);
  const drawn = [...text];
  for (let count = raw.length + 1; count <= filled.length; count++) {
    drawn[caretAfter(text, count, mask) - 1] = "_";
  }
  return drawn.join("");
}

function expectedAfter(mask: Mask, before: string, after: string): MaskedInputExpected {
  const takes = (chars: string) => [...chars].some((char) => fits(mask, before + char + after));
  const digit = takes("0123456789");
  const letter = takes("aAbBxXzZ");
  if (digit !== letter) return digit ? "digit" : "letter";
  return digit ? "other" : "nothing";
}

/**
 * An input for something that everybody writes in one form, such as an IBAN or a licence number. It
 * sets the separators while people type and keeps the caret where they work. `className` styles the
 * frame; `ref` and every other prop go to the input.
 */
export const MaskedInput = forwardRef<HTMLInputElement, MaskedInputProps>(function MaskedInput(
  {
    mask,
    value: valueProp,
    defaultValue = "",
    onValueChange,
    guide = "none",
    submit = "raw",
    uppercase = false,
    size,
    variant,
    incompleteLabel = "This isn't complete yet.",
    refusedLabel = (expected) => refusals[expected],
    children,
    className,
    name,
    form,
    required,
    disabled: ownDisabled,
    readOnly,
    placeholder,
    "aria-describedby": describedBy,
    "aria-invalid": ownInvalid,
    ...props
  },
  forwardedRef,
) {
  const cased = (text: string) => (uppercase ? text.toUpperCase() : text);
  /** A value that came with separators, from a paste into a database for example. */
  const clean = (text: string) =>
    cased(/[^\p{L}\p{Nd}]/u.test(text) ? unmask(mask, cased(text)) : text);

  const input = useRef<HTMLInputElement>(null);
  const frame = useRef<HTMLElement>(null);
  const { key, ref: resetRef } = useFormReset<HTMLInputElement>();
  const ref = useMergedRefs(input, resetRef, forwardedRef);
  const { announce, region } = useAnnounce();
  const [raw, setRaw] = useResetValue(
    key,
    valueProp === undefined ? undefined : clean(valueProp),
    clean(defaultValue),
  );
  /** A word that an input method is still working on. */
  const [draft, setDraft] = useState<string | null>(null);
  const [, renderAgain] = useReducer((count: number) => count + 1, 0);

  const text = textOf(mask, raw);
  const shown = draft ?? text;
  const complete = isMaskComplete(mask, raw);

  /** Where the caret goes once the new text is there: behind so many characters of the value, or back. */
  const caret = useRef<{ from: string; back: number; count: number } | null>(null);
  // After each render, as an owner who refuses a value may render with the same one.
  useIsomorphicLayoutEffect(() => {
    const move = caret.current;
    const element = input.current;
    caret.current = null;
    if (!move || !element) return;
    // React puts a refused text right later than this, which would take the caret to the end.
    if (element.value !== shown) element.value = shown;
    // Without the focus there is no caret, and Safari would take the focus for it.
    if ((element.getRootNode() as Document | ShadowRoot).activeElement !== element) return;
    const place = shown === move.from ? move.back : caretAfter(shown, move.count, mask);
    element.setSelectionRange(place, place);
  });

  // Half a number is checked by the browser and the Field through the input that FormValue puts right
  // behind the frame, where `required` is checked too.
  const message = raw && !complete ? incompleteLabel : "";
  const given = useRef("");
  const report = (problem: string) => {
    const checked = frame.current?.nextElementSibling as HTMLInputElement | null | undefined;
    // A Field puts the messages of its own `validate` there as well. An input that is disabled or
    // read-only has a message and doesn't say so.
    const said = checked?.validationMessage;
    if (checked && (problem || !said || said === given.current)) {
      checked.setCustomValidity(problem);
    }
    given.current = problem;
  };
  useEffect(() => {
    if (message !== given.current) report(message);
  });

  /** How many characters in a row didn't fit. */
  const refused = useRef(0);

  const take = (element: HTMLInputElement, inputType = "") => {
    const now = element.value;
    // What was dropped into the field is selected, so its end counts.
    let at = element.selectionEnd ?? now.length;
    let to = text.length - (now.length - at);
    if (to < 0 || text.slice(to) !== now.slice(at)) {
      // Not from the caret on: a browser that fills in the field.
      at = now.length;
      to = text.length;
    }
    let from = 0;
    while (from < Math.min(to, at) && text[from] === now[from]) from++;
    const first = countBefore(mask, text, raw, from);
    const last = countBefore(mask, text, raw, to);
    let [before, after] = [raw.slice(0, first), raw.slice(last)];
    const added = now.slice(from, at);
    let back = to;

    if (!added) {
      back = from;
      refused.current = 0;
      // Only a separator went, and it would come straight back.
      if (first === last && from < to) {
        if (/Forward$/.test(inputType)) after = [...after].slice(1).join("");
        else before = [...before].slice(0, -1).join("");
      }
    } else {
      const replaces = last > first;
      const whole = !before && !after;
      // A whole text may have letters and digits of the mask itself in it, such as "+49".
      const chars = whole ? unmask(mask, cased(added)) : cased(lettersAndDigits(added));
      let missed = whole && !chars && lettersAndDigits(added) ? 1 : 0;
      const start = before.length;
      for (const char of chars) {
        const next = before + char;
        const all = next + after;
        const isBroken = !fits(mask, before + after);
        // Beside what fits as a whole: the letter that was missing, or a start with another shape.
        const mends =
          (replaces || (isBroken && applyMask(loose(mask), all).refused === 0)) && fits(mask, next);
        if (fits(mask, all) || mends) before = next;
        else missed++;
      }
      if (before.length > start) refused.current = 0;
      else if (missed) {
        // Nothing of it fits, so what was marked stays as well.
        after = raw.slice(first);
        refused.current += 1;
        if (refused.current === 3) {
          refused.current = 0;
          announce(refusedLabel(expectedAfter(mask, before, raw.slice(last))));
        }
      }
    }

    const next = before + after;
    caret.current = { from: text, back: Math.max(back, 0), count: before.length };
    setDraft(null);
    renderAgain();
    if (next === raw) return;
    // Nobody is wrong while they are still writing. The effect above says it again for a submit, but
    // only after the Field has looked.
    if (given.current) report("");
    setRaw(next);
    onValueChange?.(next, {
      text: textOf(mask, next),
      complete: isMaskComplete(mask, next),
    });
  };

  const composing = useRef(false);
  const settle = (element: HTMLInputElement) => {
    if (!composing.current) return;
    composing.current = false;
    take(element);
  };

  const showsGuide = !readOnly && (guide === "full" || (guide === "rest" && raw !== ""));
  const guideText = useMemo(() => (showsGuide ? guideOf(mask, raw) : ""), [showsGuide, mask, raw]);
  const rest = draft === null ? guideText.slice(text.length) : "";

  const pattern = typeof mask === "object" ? mask.pattern : mask;
  const drawn = typeof pattern === "string" ? pattern : pattern(raw);
  const digitsOnly = !/[a*]/.test(drawn.replace(/\\[\s\S]/gu, ""));

  return (
    <FormValue
      value={submit === "text" ? text : raw}
      name={name}
      form={form}
      required={required}
      disabled={ownDisabled}
      readOnly={readOnly}
      focusRef={input}
    >
      {({ disabled, invalid, onFocus, onBlur, "aria-describedby": fieldText, ...field }) => (
        <InputGroup
          ref={frame}
          // A Field of its own, or this input would be the control of the one around it, which gets
          // the value from FormValue.
          render={<BaseField.Root />}
          data-slot="masked-input"
          size={size}
          variant={variant}
          disabled={disabled}
          readOnly={readOnly}
          // A grid, so that the guide lies exactly behind the input, whatever stands beside it.
          className={cn(
            "grid grid-cols-[auto_minmax(0,1fr)_auto] gap-x-0 [&>*]:row-start-1",
            "[&>[data-align=start]]:col-start-1 [&>[data-align=start]]:me-2 [&>[data-align=end]]:col-start-3 [&>[data-align=end]]:ms-2",
            className,
          )}
          onFocus={onFocus}
          onBlur={onBlur}
        >
          <InputGroupInput
            autoCapitalize={uppercase ? "characters" : "none"}
            autoCorrect="off"
            spellCheck={false}
            inputMode={digitsOnly ? "numeric" : undefined}
            // Numbers and codes run from left to right in every language.
            dir="ltr"
            {...field}
            {...(mergeProps<"input">(
              {
                onCompositionStart: () => {
                  composing.current = true;
                },
                onCompositionEnd: (event) => settle(event.currentTarget),
                // A browser may take the focus away in the middle of a word and not say that it ended.
                onBlur: (event) => {
                  settle(event.currentTarget);
                  refused.current = 0;
                },
              },
              props as object,
            ) as InputGroupInputProps)}
            ref={ref}
            data-slot="masked-input-text"
            type="text"
            className={cn(
              "col-start-2 w-full min-w-0 tabular-nums",
              // The guide goes on behind the text, so both begin at the left.
              guide === "none" && "rtl:text-end",
            )}
            placeholder={guide === "full" ? undefined : placeholder}
            aria-describedby={[fieldText, describedBy].filter(Boolean).join(" ") || undefined}
            aria-invalid={invalid || ownInvalid}
            value={shown}
            onValueChange={(now, { event }) => {
              if (composing.current) setDraft(now);
              else if (input.current) take(input.current, (event as InputEvent).inputType);
            }}
          />
          {rest && (
            <span
              aria-hidden="true"
              data-slot="masked-input-guide"
              dir="ltr"
              // Forced colours would put a plate behind this text, hidden or not, and so over the input's.
              className="pointer-events-none col-start-2 select-none overflow-hidden text-ellipsis whitespace-pre text-muted-foreground tabular-nums forced-color-adjust-none forced-colors:text-[GrayText]"
            >
              <span className="glowyx invisible">{text}</span>
              {/* Lines without a gap would run into one, and nobody could count them. */}
              <span className="glowyx tracking-[0.15em]">{rest}</span>
            </span>
          )}
          {children}
          {region}
        </InputGroup>
      )}
    </FormValue>
  );
});
