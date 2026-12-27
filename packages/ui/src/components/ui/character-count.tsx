"use client";

import { Field as BaseField } from "@base-ui/react/field";
import { cn } from "cn";
import { forwardRef, useContext, useEffect, useId, useMemo, useRef, useState } from "react";
import { useAnnounce } from "../../hooks/use-announce.js";
import { useDebouncedValue } from "../../hooks/use-debounced-value.js";
import { useFormatLocale } from "../../hooks/use-format-locale.js";
import { useMergedRefs } from "../../hooks/use-merged-refs.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { countText, type TextUnit } from "../../lib/count-text.js";
import { InputGroupContext } from "../../lib/input-group-context.js";

/** What the count's words are made from. */
export interface CharacterCountValue {
  count: number;
  max: number;
  /** How many are left. Below 0 when there are too many. */
  left: number;
  unit: TextUnit;
}

export interface CharacterCountOwnProps {
  /** The most there should be. More can be typed: refuse it in the Field's `validate`. */
  max: number;
  /**
   * What is counted: characters or words as people see them, or for a database column that counts
   * otherwise `"code-units"` (JavaScript's `length`) or `"bytes"` (UTF-8). Default `"characters"`.
   */
  unit?: TextUnit | undefined;
  /**
   * Shows the count only from this part of `max` on, such as `0.8`. Its place is kept free. Default
   * `0`.
   */
  threshold?: number | undefined;
  /** Words, a small ring, or a line across the field. Default `"text"`. */
  variant?: "text" | "ring" | "bar" | undefined;
  /** The text to count. Only for a control that isn't in the same Field or Input Group. */
  value?: string | undefined;
  /** The words of the count, shown and spoken. Default "12 characters left", "3 characters too many". */
  format?: ((value: CharacterCountValue) => string) | undefined;
  /** The limit, read with the field, and shown until the text is known. Default "Up to 200 characters". */
  limitLabel?: string | undefined;
  /**
   * The language of the numbers, by default the visitor's, and of the words that are counted, by
   * default English as in `countText`.
   */
  locale?: Intl.LocalesArgument | undefined;
}

export type CharacterCountProps = Omit<
  PartProps<"span">,
  "children" | "color" | keyof CharacterCountOwnProps
> &
  CharacterCountOwnProps;

const nouns: Record<TextUnit, readonly [one: string, many: string]> = {
  characters: ["character", "characters"],
  words: ["word", "words"],
  "code-units": ["character", "characters"],
  bytes: ["byte", "bytes"],
};
const nounOf = (unit: TextUnit, count: number) => nouns[unit][count === 1 ? 0 : 1];

/** From here on the count is marked and spoken, unless `threshold` says otherwise. */
const NEAR = 0.8;
/** A longer text takes milliseconds to count, which typing would feel at each key. */
const LONG = 10_000;

type Control = HTMLInputElement | HTMLTextAreaElement;

const typedIn =
  "textarea,input:not([type=hidden],[type=checkbox],[type=radio],[type=file],[aria-hidden=true])";

const controlBeside = (element: Element | null): Control | null =>
  (
    element?.closest("[data-slot=field]") ?? element?.closest("[data-slot=input-group]")
  )?.querySelector<Control>(typedIn) ?? null;

/** The text of the control that shares a Field with `ref`, or `null` until it is known. */
function useTextBeside(ref: { current: Element | null }, enabled: boolean): string | null {
  const [control, setControl] = useState<Control | null>(null);
  const [text, setText] = useState<string | null>(null);

  // After every render, since the field may have got another control, or its owner another value.
  // eslint-disable-next-line -- what it depends on is chosen on purpose
  useEffect(() => {
    const found = enabled ? controlBeside(ref.current) : null;
    setControl(found);
    setText(found?.value ?? null);
  });

  useEffect(() => {
    if (!control) return;
    const read = () => setText(control.value);
    let timer: ReturnType<typeof setTimeout> | undefined;
    // The browser empties the control only after the event has been through the page.
    const onReset = (event: Event) => {
      if (event.target === control.form) timer = setTimeout(read, 0);
    };
    const root = control.getRootNode();
    control.addEventListener("input", read);
    control.addEventListener("change", read);
    root.addEventListener("reset", onReset, true);
    // No event tells of a value that the owner sets. React writes it into the element's default too.
    const observer = new MutationObserver(read);
    observer.observe(control, {
      attributeFilter: ["value"],
      childList: true,
      characterData: true,
      subtree: true,
    });
    return () => {
      clearTimeout(timer);
      control.removeEventListener("input", read);
      control.removeEventListener("change", read);
      root.removeEventListener("reset", onReset, true);
      observer.disconnect();
    };
  }, [control]);

  return text;
}

/**
 * Says how many characters or words are left in a field. Put it in the Field, after the control or
 * beside the description: it finds the control by itself.
 */
export const CharacterCount = forwardRef<HTMLElement, CharacterCountProps>(function CharacterCount(
  {
    max,
    unit = "characters",
    threshold = 0,
    variant = "text",
    value,
    format,
    limitLabel,
    locale,
    ...props
  },
  forwardedRef,
) {
  const root = useRef<HTMLElement>(null);
  const ref = useMergedRefs(root, forwardedRef);
  const beside = useTextBeside(root, value === undefined);
  const text = useDebouncedValue(value ?? beside, (next) =>
    next !== null && next.length > LONG ? 300 : 0,
  );
  const count = useMemo(
    () => (text === null ? null : countText(text, unit, locale)),
    [text, unit, locale],
  );

  const language = useFormatLocale(locale);
  const number = useMemo(() => new Intl.NumberFormat(language), [language]);
  const { announce, region } = useAnnounce();

  // Read with the control: as its Field's description, or through the Input Group it stands in.
  const limitId = useId();
  // Outside a Field its description has nothing to register with, and throws.
  const [inField, setInField] = useState(false);
  useEffect(() => setInField(Boolean(root.current?.closest("[data-slot=field]"))), []);
  const { describe } = useContext(InputGroupContext);
  useEffect(() => describe(limitId), [describe, limitId]);
  const limit = limitLabel ?? `Up to ${number.format(max)} ${nounOf(unit, max)}`;

  const limitProps = {
    id: limitId,
    "data-slot": "character-count-limit",
    className: "sr-only",
    children: limit,
  };

  const left = max - (count ?? 0);
  const over = left < 0;
  const near = count !== null && count >= max * (threshold > 0 ? threshold : NEAR);
  const shown = threshold <= 0 || near;
  const words = format
    ? format({ count: count ?? 0, max, left, unit })
    : `${number.format(Math.abs(left))} ${nounOf(unit, Math.abs(left))} ${over ? "too many" : "left"}`;

  // Not at the start: what the field holds then is no news.
  const last = useRef<number | null>(null);
  // biome-ignore lint/correctness/useExhaustiveDependencies: only another count is worth saying
  useEffect(() => {
    if (last.current !== null && last.current !== count) announce(near ? words : "");
    last.current = count;
    // eslint-disable-next-line -- what it depends on is chosen on purpose
  }, [count]);

  const part = max > 0 ? Math.min((count ?? 0) / max, 1) : 1;

  return usePart(
    "span",
    "character-count",
    cn(
      // relative holds the text for screen readers, or it would escape a box that scrolls.
      "relative shrink-0 text-muted-foreground text-sm tabular-nums",
      near && "text-foreground",
      over && "font-medium text-destructive forced-colors:font-bold",
      variant === "bar"
        ? "flex h-1 w-full items-center forced-colors:h-2"
        : "ms-auto block w-fit text-end",
    ),
    {
      ...props,
      children: (
        <>
          <span
            aria-hidden="true"
            data-slot={`character-count-${variant}`}
            className={cn(
              variant === "ring" && "relative flex size-7 items-center justify-center",
              variant === "bar" &&
                "h-0.5 w-full overflow-hidden rounded-full bg-border transition-[height] duration-150 [print-color-adjust:exact] motion-reduce:transition-none forced-colors:h-1.5 forced-colors:border forced-colors:border-[CanvasText]",
              // Thicker, since a line has no words to say it.
              variant === "bar" && over && "h-1 forced-colors:h-2",
              !shown && "invisible",
            )}
            suppressHydrationWarning
          >
            {variant === "text" && (count === null ? limit : words)}
            {variant === "ring" && (
              <>
                <svg
                  data-slot="character-count-circle"
                  aria-hidden="true"
                  viewBox="0 0 28 28"
                  fill="none"
                  strokeWidth={2.5}
                  className={cn(
                    "absolute inset-0 size-full -rotate-90 transition-[scale] duration-150 motion-reduce:transition-none",
                    count !== null && count >= max * 0.9 ? "scale-100" : "scale-[0.714]",
                    // Three digits need all the room.
                    left <= -100 && "invisible",
                  )}
                >
                  <circle
                    data-slot="character-count-track"
                    cx="14"
                    cy="14"
                    r="12.5"
                    className="stroke-border"
                  />
                  {part > 0 && (
                    <circle
                      data-slot="character-count-fill"
                      cx="14"
                      cy="14"
                      r="12.5"
                      pathLength={100}
                      strokeDasharray={`${part * 100} 200`}
                      className={cn(
                        over
                          ? "stroke-destructive"
                          : "stroke-(color:--glowyx-character-count-fill,--theme(--color-primary))",
                        "forced-colors:stroke-[CanvasText]",
                      )}
                    />
                  )}
                </svg>
                {count !== null && count >= max * 0.9 && (
                  <span
                    data-slot="character-count-number"
                    className="relative text-[0.6875rem] leading-none tracking-tight"
                    suppressHydrationWarning
                  >
                    {number.format(left)}
                  </span>
                )}
              </>
            )}
            {variant === "bar" && (
              <span
                data-slot="character-count-fill"
                style={{ width: `${part * 100}%` }}
                className={cn(
                  "block h-full rounded-full [print-color-adjust:exact] forced-colors:bg-[Highlight]",
                  over
                    ? "bg-destructive"
                    : "bg-(--glowyx-character-count-fill,--theme(--color-primary))",
                )}
              />
            )}
          </span>
          {inField ? (
            <BaseField.Description render={<span />} {...limitProps} />
          ) : (
            <span suppressHydrationWarning {...limitProps} />
          )}
          {region}
        </>
      ),
    },
    ref,
    {
      "data-near": near ? "" : undefined,
      "data-over": over ? "" : undefined,
    },
  );
});
