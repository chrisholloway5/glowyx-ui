"use client";

import { cn } from "cn";
import {
  type FocusEvent,
  forwardRef,
  type KeyboardEvent,
  type RefObject,
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
} from "react";
import { useAnnounce } from "../../hooks/use-announce.js";
import { useFormReset } from "../../hooks/use-form-reset.js";
import { useFormatLocale } from "../../hooks/use-format-locale.js";
import { useMergedRefs } from "../../hooks/use-merged-refs.js";
import { useStableCallback } from "../../hooks/use-stable-callback.js";
import { useSteadyPending } from "../../hooks/use-steady-pending.js";
import type { FieldSize } from "../../lib/field-styles.js";
import type { FieldVariant } from "../../lib/field-variants.js";
import { countryName } from "../../lib/region-data.js";
import { normalizeTaxId, taxIdCountry, taxIdFormat } from "../../lib/tax-id.js";
import { InlineMessage, type InlineMessageProps } from "./inline-message.js";
import { Input, type InputProps } from "./input.js";

/** What a register answered. */
export interface TaxIdResult {
  /** `unavailable` when it could not be asked, which says nothing about the number. */
  status: "valid" | "invalid" | "unavailable";
  /** The name it is registered to, for the customer to compare. */
  name?: string | null | undefined;
  /** The address it is registered to. */
  address?: string | null | undefined;
}

/** The words that the field says, for another language. */
export interface TaxIdFieldLabels {
  /** The line below the empty field. Default "Such as ATU12345678". */
  example: (example: string) => string;
  /** For a wrong shape. Default "Should look like ATU12345678". */
  shape: (example: string) => string;
  /** For the number of another country. Default "A number of another country: Germany". */
  foreign: (country: string) => string;
  /** Default "Checking the number". */
  checking: string;
  /** Default "Registered to Lindner GmbH, Graz", or "This number is registered". */
  valid: (name: string, address: string) => string;
  /** Default "Not registered. Check for a typing mistake". */
  invalid: string;
  /** Default "Can't be checked now. You can go on". */
  unavailable: string;
}

const defaultLabels: TaxIdFieldLabels = {
  example: (example) => `Such as ${example}`,
  shape: (example) => `Should look like ${example}`,
  foreign: (country) => `A number of another country: ${country}`,
  checking: "Checking the number",
  valid: (name, address) =>
    name ? `Registered to ${name}${address && `, ${address}`}` : "This number is registered",
  invalid: "Not registered. Check for a typing mistake",
  unavailable: "Can't be checked now. You can go on",
};

/** What is known about the text in the field, and why it changed. */
export interface TaxIdFieldChangeDetails {
  /** The number as registers want it, such as "ATU12345678". Store this one. */
  id: string;
  /** Whether it has the shape of the country. Where no shape is known, whether there is a text. */
  complete: boolean;
  /** `input` is typing, pasting and autofill, `clean` the tidying after the field is left. */
  reason: "input" | "clean";
  event: Event;
}

export interface TaxIdFieldOwnProps {
  /** The country of the company, by its code of two letters: "AT". Northern Ireland is "XI". */
  country: string;
  /** The text in the field, when you keep it yourself. */
  value?: string | undefined;
  /** The text at the start. */
  defaultValue?: string | undefined;
  /** Runs with the text at every change, and with the tidy number beside it. */
  onValueChange?: ((value: string, details: TaxIdFieldChangeDetails) => void) | undefined;
  /**
   * Asks your server about a number once it is whole and typing has stopped. Where a longer one fits
   * too, as in Romania, that is after the field is left. `signal` ends when the answer isn't wanted any
   * more. A promise that is rejected counts as `unavailable`.
   */
  onCheck?: ((id: string, signal: AbortSignal) => Promise<TaxIdResult>) | undefined;
  /** Runs with what `onCheck` threw. Without this handler it goes to the console. */
  onError?: ((error: unknown) => void) | undefined;
  /** The answer, when you keep it yourself. `onCheck` isn't called then. Null for none. */
  result?: TaxIdResult | null | undefined;
  /** Whether the number is being checked, when you keep it yourself. */
  pending?: boolean | undefined;
  /** The language of the names of countries. Without it, the visitor's own. */
  locale?: Intl.LocalesArgument | undefined;
  /** The height and the text, as Button's: 32, 40 or 44px high. Default `"md"`. */
  size?: FieldSize | undefined;
  /** The look: a border, a soft fill, or neither until it has the focus. Default `"outline"`, or what a `FieldVariantProvider` around it says. */
  variant?: FieldVariant | undefined;
  /** The words, for another language. */
  labels?: Partial<TaxIdFieldLabels> | undefined;
  /** Styles the box around the input and the line below it. */
  className?: string | undefined;
}

/** Every other prop of Input goes to the input. */
export type TaxIdFieldProps = Omit<InputProps, keyof TaxIdFieldOwnProps | "type" | "render"> &
  TaxIdFieldOwnProps;

// Physical sides: text-right. A number reads from the left on every page, but stands at the page's start.

/** How long typing rests before the register is asked, in milliseconds. */
const REST = 500;

const tones = {
  example: "default",
  shape: "warning",
  foreign: "warning",
  checking: "loading",
  valid: "success",
  invalid: "error",
  unavailable: "info",
} as const satisfies Record<keyof TaxIdFieldLabels, InlineMessageProps["tone"]>;

/** A name from a register, whose direction must not turn the sentence around it. */
const isolated = (text: string | null | undefined) => {
  const bare = text?.trim();
  return bare ? `\u2068${bare}\u2069` : "";
};

/** Whether a whole number is also the beginning of a longer one: Romania's have two to ten figures. */
const goesOn = (id: string, pattern: RegExp) =>
  ["1", "11", "111", "A"].some((more) => pattern.test(id + more));

/** Changes the text as typing does, so that React, a Field and a form library all hear of it. */
function writeInto(input: HTMLInputElement, text: string) {
  const { prototype } = (input.ownerDocument.defaultView ?? window).HTMLInputElement;
  Object.getOwnPropertyDescriptor(prototype, "value")?.set?.call(input, text);
  input.dispatchEvent(new Event("input", { bubbles: true }));
}

/**
 * Runs something once no button of the mouse is down. A press on Save takes the focus away first: a
 * second line that came at that moment would move Save from under the mouse, and the press be lost.
 */
function useAfterPress(input: RefObject<HTMLInputElement>) {
  const isDown = useRef(false);
  const waiting = useRef<(() => void) | null>(null);
  useEffect(() => {
    const page = input.current?.ownerDocument;
    if (!page) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const press = () => {
      isDown.current = true;
    };
    const release = () => {
      // The click comes right behind it.
      timer = setTimeout(() => {
        isDown.current = false;
        waiting.current?.();
        waiting.current = null;
      });
    };
    page.addEventListener("mousedown", press, true);
    page.addEventListener("mouseup", release, true);
    return () => {
      clearTimeout(timer);
      page.removeEventListener("mousedown", press, true);
      page.removeEventListener("mouseup", release, true);
    };
  }, [input]);
  return useCallback((run: (() => void) | null) => {
    waiting.current = isDown.current ? run : null;
    if (!isDown.current) run?.();
  }, []);
}

/**
 * An input for a company's VAT or tax number. It tidies the number after the field is left, says when
 * the shape is wrong for the country, and has your server ask the register. Only a register's "no"
 * marks it as wrong, and nothing holds the form back. `className` styles the box around it all; `ref`
 * and every other prop go to the input.
 */
export const TaxIdField = forwardRef<HTMLInputElement, TaxIdFieldProps>(function TaxIdField(
  {
    country,
    value,
    defaultValue = "",
    onValueChange,
    onCheck,
    onError,
    result: givenResult,
    pending: givenPending,
    locale: ownLocale,
    size = "md",
    variant,
    labels,
    className,
    disabled,
    readOnly,
    onFocus,
    onBlur,
    onKeyDown,
    ...props
  },
  forwardedRef,
) {
  const words = { ...defaultLabels, ...labels };
  const locale = useFormatLocale(ownLocale);
  const lineId = useId();
  const { key: resets, ref: resetRef } = useFormReset(forwardedRef);
  const input = useRef<HTMLInputElement>(null);
  const ref = useMergedRefs(input, resetRef);
  const isCleaning = useRef(false);
  const afterPress = useAfterPress(input as RefObject<HTMLInputElement>);
  const { announce, region } = useAnnounce();

  const [typed, setTyped] = useState(defaultValue);
  /** Whether somebody is done with the text: half a number isn't wrong while it is being typed. */
  const [isLeft, setIsLeft] = useState(true);
  const [seen, setSeen] = useState(resets);
  if (seen !== resets) {
    setSeen(resets);
    setTyped(defaultValue);
    setIsLeft(true);
  }

  const text = value ?? typed;
  const format = taxIdFormat(country);
  const id = normalizeTaxId(text, country);
  const isWhole = format ? format.pattern.test(id) : id !== "";

  // Where no shape is known, or a longer number fits too, only leaving the field says that it is whole.
  const isDone = isLeft || (format !== null && !goesOn(id, format.pattern));
  const isAsked = onCheck && givenResult === undefined && isWhole && isDone;
  const question = isAsked && !disabled ? `${country.trim().toUpperCase()} ${id}` : null;
  const [answer, setAnswer] = useState<{ question: string; result: TaxIdResult } | null>(null);
  const isAnswered = answer !== null && answer.question === question;
  const pending = givenPending ?? (question !== null && !isAnswered);
  const spins = useSteadyPending(pending);
  const result = givenResult === undefined ? (isAnswered ? answer.result : null) : givenResult;

  const check = useStableCallback(onCheck);
  const report = useStableCallback((error: unknown) => {
    if (onError) onError(error);
    else console.error(error);
  });
  useEffect(() => {
    if (!question || isAnswered) return;
    const controller = new AbortController();
    const { signal } = controller;
    const timer = setTimeout(async () => {
      let result: TaxIdResult = { status: "unavailable" };
      try {
        result = (await check(question.slice(question.indexOf(" ") + 1), signal)) ?? result;
      } catch (error) {
        if (!signal.aborted) report(error);
      }
      if (!signal.aborted) setAnswer({ question, result });
    }, REST);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [question, isAnswered, check, report]);

  const example = format?.example ?? "";
  let says: keyof TaxIdFieldLabels = "example";
  let line = example && words.example(example);
  if (isWhole) {
    if (spins) {
      says = "checking";
      line = words.checking;
    } else if (result && !pending) {
      says = result.status;
      line =
        says === "valid"
          ? words.valid(isolated(result.name), isolated(result.address))
          : words[result.status as "invalid" | "unavailable"];
    }
  } else if (isLeft && id && format) {
    const other = taxIdCountry(id);
    says = other ? "foreign" : "shape";
    line = other ? words.foreign(countryName(other, locale)) : words.shape(example);
  }

  // What was there from the start is read with the field.
  const spoken = says === "example" || says === "checking" ? "" : line;
  const said = useRef(spoken);
  useEffect(() => {
    if (said.current === spoken) return;
    said.current = spoken;
    announce(spoken);
  }, [spoken, announce]);

  const clean = useStableCallback(() => {
    const element = input.current;
    if (!element || !format || element.readOnly || element.disabled) return;
    const whole = normalizeTaxId(element.value, country);
    if (whole === element.value || !format.pattern.test(whole)) return;
    isCleaning.current = true;
    writeInto(element, whole);
    isCleaning.current = false;
  });

  const lastCountry = useRef(country);
  useEffect(() => {
    if (lastCountry.current === country) return;
    lastCountry.current = country;
    // The text stays, and may be a whole number in the new country.
    if (isLeft) clean();
  }, [country, isLeft, clean]);

  return (
    <div
      data-slot="tax-id-field"
      data-size={size}
      data-status={says}
      aria-busy={pending || undefined}
      className={cn("relative flex w-full min-w-0 flex-col gap-1.5", className)}
    >
      <Input
        type="text"
        autoCapitalize="characters"
        autoCorrect="off"
        spellCheck={false}
        // Letters and figures read from left to right in every language.
        dir="ltr"
        // Left out else, or it would take away what a Field says.
        {...(says === "invalid" && { "aria-invalid": true })}
        {...props}
        ref={ref}
        data-slot="tax-id-field-input"
        size={size}
        variant={variant}
        disabled={disabled}
        readOnly={readOnly}
        value={value}
        defaultValue={value === undefined ? defaultValue : undefined}
        aria-describedby={[props["aria-describedby"], lineId].filter(Boolean).join(" ")}
        className="tabular-nums rtl:text-right"
        onValueChange={(next, { event }) => {
          setTyped(next);
          if (!isCleaning.current) setIsLeft(false);
          const tidy = normalizeTaxId(next, country);
          onValueChange?.(next, {
            id: tidy,
            complete: format ? format.pattern.test(tidy) : tidy !== "",
            reason: isCleaning.current ? "clean" : "input",
            event,
          });
        }}
        onFocus={(event: FocusEvent<HTMLInputElement>) => {
          afterPress(null);
          onFocus?.(event as Parameters<NonNullable<typeof onFocus>>[0]);
        }}
        onBlur={(event: FocusEvent<HTMLInputElement>) => {
          const { currentTarget, relatedTarget } = event;
          const { activeElement } = currentTarget.getRootNode() as Document | ShadowRoot;
          // Another window has come before this one: whoever comes back types on.
          if (relatedTarget !== null || activeElement !== currentTarget) {
            // At once, so that a press on Save sends the tidy number.
            clean();
            afterPress(() => setIsLeft(true));
          }
          onBlur?.(event as Parameters<NonNullable<typeof onBlur>>[0]);
        }}
        onKeyDown={(event: KeyboardEvent<HTMLInputElement>) => {
          onKeyDown?.(event as Parameters<NonNullable<typeof onKeyDown>>[0]);
          if (event.key !== "Enter" || event.defaultPrevented || event.nativeEvent.isComposing) {
            return;
          }
          // Enter sends the form without leaving the field.
          clean();
          setIsLeft(true);
        }}
      />
      {/* A line high also when it is empty, so that nothing below moves. */}
      <div data-slot="tax-id-field-line" className="min-h-5">
        <InlineMessage
          id={lineId}
          data-slot="tax-id-field-message"
          tone={tones[says]}
          toneLabel={null}
          className={cn(
            // Anywhere, so that a long name can't widen a grid that the field stands in.
            "*:data-[slot=inline-message-text]:wrap-anywhere",
            says === "example" && "text-muted-foreground",
          )}
        >
          {line}
        </InlineMessage>
      </div>
      {region}
    </div>
  );
});
