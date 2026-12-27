"use client";

import { mergeProps } from "@base-ui/react/merge-props";
import type { UseRenderComponentProps } from "@base-ui/react/use-render";
import { cn } from "cn";
import {
  type AnimationEvent,
  type CSSProperties,
  forwardRef,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useFormatLocale } from "../../hooks/use-format-locale.js";
import { useRender } from "../../hooks/use-render.js";
import { useReveal } from "../../hooks/use-reveal.js";
import { safeSeconds, seconds } from "../../lib/effect-numbers.js";
import { cobalt, deepen } from "../../lib/glow.js";

/**
 * Milliseconds that a row of the count shows. Not 1000/30: rows that end exactly on a display's
 * frame tear between the places. The CSS below has the same number.
 */
const rowTime = 33;
/** Rows the starting number holds for. */
const hold = 4;

const styles = [
  "@keyframes glowyx-count-up-ink{0%{color:color-mix(in srgb,currentColor .2%,transparent);animation-timing-function:step-end}.01%{color:var(--glowyx-count-up-color)}}",
  "@keyframes glowyx-count-up-lit{from,to{visibility:visible}}",
  "@keyframes glowyx-count-up-unlit{from,to{visibility:visible;opacity:.22}}",
  "@keyframes glowyx-count-up-reel{from{transform:translateY(0)}to{transform:translateY(-100%)}}",
  "[data-glowyx-count-up] [data-count-up-cell]{position:relative}",
  // As wide as its place, and a wider glyph stands out on both sides: a wider window would make a
  // page scroll sideways where large type ends at a phone's margin. Letter spacing is inherited,
  // because the place includes it: without it, the reel's glyph would stand beside the text's.
  "[data-glowyx-count-up] [data-count-up-reel],[data-glowyx-count-up] [data-count-up-cell]::after{position:absolute;left:0;right:0;display:flex;justify-content:center;top:50%;height:1.2em;margin-top:-.6em;overflow-x:visible;overflow-y:clip;line-height:1.2;white-space:pre;text-align:center;text-indent:0;color:var(--glowyx-count-up-color);visibility:hidden}",
  "[data-glowyx-count-up] [data-count-up-reel]::before{content:attr(data-reel);display:block;height:calc(var(--glowyx-count-up-rows) * 1.2em)}",
  "[data-glowyx-count-up] [data-count-up-cell]::after{content:attr(data-unlit)}",
  "@media screen and (prefers-reduced-motion: no-preference) and (forced-colors: none){",
  "[data-glowyx-count-up] [data-count-up-cell]{animation:glowyx-count-up-ink .6s ease-out calc(var(--glowyx-count-up-delay) + var(--glowyx-count-up-settle) * 33ms) backwards}",
  "[data-glowyx-count-up] [data-count-up-reel]{animation:glowyx-count-up-lit calc(var(--glowyx-count-up-rows) * 33ms) linear var(--glowyx-count-up-delay) backwards}",
  "[data-glowyx-count-up] [data-count-up-reel]::before{animation:glowyx-count-up-reel calc(var(--glowyx-count-up-rows) * 33ms) steps(var(--glowyx-count-up-rows)) var(--glowyx-count-up-delay) both}",
  "[data-glowyx-count-up] [data-count-up-cell]::after{animation:glowyx-count-up-unlit 1ms linear calc(var(--glowyx-count-up-delay) + var(--glowyx-count-up-blank) * 33ms) backwards}",
  "[data-glowyx-count-up][data-reveal=armed] *,[data-glowyx-count-up][data-reveal=armed] *::before,[data-glowyx-count-up][data-reveal=armed] *::after,[data-glowyx-count-up][data-reveal=done] *,[data-glowyx-count-up][data-reveal=done] *::before,[data-glowyx-count-up][data-reveal=done] *::after{animation:none!important}",
  "[data-glowyx-count-up][data-reveal=armed] [data-count-up-cell]{color:color-mix(in srgb,currentColor .2%,transparent)}",
  "}",
].join("");

/** Right-to-left letters, and the invisible mark that `Intl` writes in Arabic and Hebrew. */
const rightToLeft = /[\u0590-\u08ff\u200f\ufb1d-\ufdff\ufe70-\ufeff]/;

/** One count: what it goes to, where it starts, and whether it was already counting. */
interface Span {
  value: number;
  from: number;
  moving: boolean;
}

interface Plan {
  cells: Cell[];
  /** The number shown in each row. */
  numbers: number[];
}

interface Cell {
  key: string;
  text: string;
  /** One of the digits, or a sign between them. */
  core: boolean;
  /** What this place shows in each row. Missing when it never changes. */
  column?: string[] | undefined;
  /** Shown faintly until the place lights up. */
  unlit?: string | undefined;
  /** Rows before it lights up, and rows before it reaches its final glyph. */
  blank: number;
  settle: number;
}

/**
 * The number as `Intl` writes it, a cell for each glyph. The rows in between fill the final
 * number's own places, so the format, the width and the last row are always the final ones.
 */
function plan({ value, from, moving }: Span, count: number, formatter: Intl.NumberFormat): Plan {
  const { locale, numberingSystem } = formatter.resolvedOptions();
  const one = new Intl.NumberFormat(locale, { numberingSystem, useGrouping: false });
  const digits = Array.from({ length: 10 }, (_, digit) => one.format(digit));

  const glyphs = formatter
    .formatToParts(value)
    .flatMap(({ type, value: text }) => Array.from(text, (glyph) => ({ type, text: glyph })));
  const isMark = (type: string) => type === "group" || type === "decimal";
  const isDigit = (type: string) => type === "integer" || type === "fraction";
  const written = glyphs.filter(({ type }) => isDigit(type));
  const places = written.length;
  const fraction = written.filter(({ type }) => type === "fraction").length;
  const target = Number(written.map(({ text }) => digits.indexOf(text)).join(""));

  // Nothing to count: zero, no digits at all, no change, or too many digits to count in.
  const still = !target || target > Number.MAX_SAFE_INTEGER || from === value;
  const sameSign = Number.isFinite(from) && Math.sign(from) === Math.sign(value);
  const start =
    still || !sameSign ? 0 : Math.min(Math.round((target * from) / value), 10 ** places - 1);
  // A count that was already going keeps going: no hold, and no slow start.
  const lead = moving ? 0 : hold;
  const amounts = Array.from({ length: lead + count }, (_, row) => {
    const t = Math.max(0, row - lead) / Math.max(1, count - 1);
    // Multiplied, not raised to a power: ** differs in its last bit from one engine to the next.
    const rest = 1 - (moving ? t : t * t);
    const eased = 1 - rest * rest * rest;
    return row === lead + count - 1 ? target : Math.round(start + (target - start) * eased);
  });
  const table = amounts.map((amount) => String(amount).padStart(places, "0"));
  const final = table[table.length - 1] ?? "";

  const seen: Record<string, number> = {};
  let place = 0;
  const cells = glyphs.map(({ type, text }): Cell => {
    const digit = isDigit(type);
    // Places are counted from the right, and a sign goes with the digit after it, so a change of
    // language keeps each element where it is. React would start a moved one again.
    const name = `${digit ? "digit" : type}-${places - place}`;
    seen[name] = (seen[name] ?? 0) + 1;
    const plain: Cell = {
      key: `${name}:${seen[name]}`,
      text,
      core: digit || isMark(type),
      blank: 0,
      settle: 0,
    };
    const at = digit ? place++ : place;
    if (still || !plain.core) return plain;

    const reached = (row: string) => Number(row.slice(0, digit ? at + 1 : at)) > 0;
    // Always lit: the ones place, a fraction with its point, and the zeros that a format puts in front.
    const always = type === "decimal" || (digit && places - at <= fraction + 1) || !reached(final);
    const column = table.map((row) => {
      if (!always && !reached(row)) return "";
      return digit ? (digits[Number(row[at])] ?? "") : text;
    });
    let settle = column.length;
    while (settle > 0 && column[settle - 1] === text) settle--;
    return {
      ...plain,
      settle,
      column,
      blank: column.filter((glyph) => glyph === "").length,
      unlit: column[0] === "" ? (digit ? digits[0] : text) : undefined,
    };
  });
  // A sign between digits cools with the digit after it, so the number cools in one piece.
  for (let i = cells.length - 2; i >= 0; i--) {
    const [sign, next] = [cells[i], cells[i + 1]];
    if (sign?.column && next && !sign.key.startsWith("digit")) {
      sign.settle = Math.max(sign.settle, next.settle);
    }
  }
  return {
    // What never changes gets no reel, a sign between digits that stay the same included.
    cells: cells.map((cell) =>
      cell.settle > 0 ? cell : { ...cell, column: undefined, unlit: undefined },
    ),
    numbers: amounts.map((amount) => (still ? value : (value * amount) / target)),
  };
}

/** The count's own animations: an app may have put others on the same element. */
const playing = (root: Element | null, name = "") =>
  ((root?.getAnimations?.({ subtree: true }) ?? []) as CSSAnimation[]).filter((each) =>
    each.animationName?.startsWith(`glowyx-count-up-${name}`),
  );

export interface CountUpOwnProps {
  /** The number to count to. It ends on exactly this, as the formatter writes it. */
  value: number;
  /** The number to start from. Default `0`. With more digits than `value`, it starts at the largest number that fits. */
  from?: number | undefined;
  /** How to write the number: `Intl.NumberFormat` options, such as a currency. */
  format?: Intl.NumberFormatOptions | undefined;
  /** The language to write it in. Default: the visitor's own, after "en-US" on the server and during hydration. */
  locale?: Intl.LocalesArgument | undefined;
  /** Seconds the count takes. Default `1.4`. */
  duration?: number | undefined;
  /** The light of the number while it counts. Default: the theme's cobalt, deepened to stay readable. */
  color?: string | undefined;
  /** Seconds to wait before counting. Default `0`. */
  delay?: number | undefined;
  /** Count again, from `from`, each time the number comes back into view. Default `false`: once. */
  replay?: boolean | undefined;
}

export type CountUpProps = Omit<UseRenderComponentProps<"span">, "ref" | "children"> &
  CountUpOwnProps;

/**
 * Counts to a number when it is first seen. Its places light up as the count gets there, and each
 * cools to the text colour as it settles. Screen readers get the final number alone.
 */
export const CountUp = forwardRef<HTMLElement, CountUpProps>(function CountUp(
  {
    value,
    from = 0,
    format,
    locale,
    duration = 1.4,
    color,
    delay = 0,
    replay = false,
    render,
    className,
    style,
    ...props
  },
  forwardedRef,
) {
  const ref = useRef<HTMLElement>(null);
  const [span, setSpan] = useState<Span>({ value, from, moving: false });
  const key = `${span.from}>${span.value}`;
  const [state, settle] = useReveal(ref, { replay, subject: key });
  // Not seen yet, or waiting to be seen again: it counts from the props, whatever came before.
  const other = span.moving || !Object.is(span.value, value) || !Object.is(span.from, from);
  if (state === "armed" && other) setSpan({ value, from, moving: false });

  const resolved = useFormatLocale(locale);
  // By its JSON, so that an object written inline changes nothing.
  const options = JSON.stringify(format);
  const formatter = useMemo(
    () => new Intl.NumberFormat(resolved, options === undefined ? undefined : JSON.parse(options)),
    [resolved, options],
  );
  const count = Math.max(1, Math.round((safeSeconds(duration) * 1000) / rowTime));
  const { cells, numbers } = useMemo(() => plan(span, count, formatter), [span, count, formatter]);
  const wait = span.moving ? 0 : safeSeconds(delay);

  // A place that only the new language has joins the count where the others are. When they have all
  // ended, as before a late hydration, the reveal is done: their reels hold on, so no event says so.
  useEffect(() => {
    if (!cells.some((cell) => cell.column)) return;
    const all = playing(ref.current);
    const starts = all.map((each) => Number(each.startTime ?? Number.POSITIVE_INFINITY));
    const began = Math.min(...starts);
    for (const each of all) {
      if (began < Number.POSITIVE_INFINITY && each.startTime !== began) each.startTime = began;
    }
    if (all.length > 0 && playing(ref.current, "ink").length === 0) settle();
  }, [cells, settle]);

  // A new value counts on from the number on screen, which the running reel knows.
  useEffect(() => {
    if (Object.is(span.value, value)) return;
    const [reel] = playing(ref.current, "reel");
    // NaN without a reel, which makes the comparison below false.
    const row = Math.floor((Number(reel?.currentTime) - wait * 1000) / rowTime);
    setSpan(
      row < numbers.length - 1
        ? {
            value,
            from: numbers[Math.max(row, 0)] ?? span.from,
            moving: row > 0 || span.moving,
          }
        : { value, from: span.value, moving: false },
    );
  }, [value, span, numbers, wait]);

  const text = cells.map((cell) => cell.text).join("");
  const last = cells.reduce((most, cell) => Math.max(most, cell.settle), 0);
  const lastCell = cells.find((cell) => cell.column && cell.settle === last);
  const onAnimationEnd = (event: AnimationEvent) => {
    // The reel's own end passes through here too, and comes earlier.
    if (event.animationName === "glowyx-count-up-ink") settle();
  };
  const first = cells.findIndex((cell) => cell.core);
  const core = cells.filter((cell) => cell.core);
  const outside = (part: Cell[]) => part.map((cell) => cell.text).join("");

  const own: Record<string, unknown> = {
    "data-glowyx-count-up": "",
    "data-reveal": state === "auto" ? undefined : state,
    className: cn("glowyx relative whitespace-nowrap tabular-nums", className),
    style: {
      "--glowyx-count-up-color": color ?? deepen(cobalt, 90),
      "--glowyx-count-up-rows": numbers.length,
      "--glowyx-count-up-delay": seconds(wait),
      ...style,
    } as CSSProperties,
    children: (
      <>
        <span className="glowyx sr-only select-none" suppressHydrationWarning>
          {formatter.format(value)}
        </span>
        <span
          key={key}
          aria-hidden="true"
          dir={rightToLeft.test(text) ? undefined : "ltr"}
          suppressHydrationWarning
        >
          {outside(first < 0 ? cells : cells.slice(0, first))}
          {/* The reels are positioned, which would turn the order of the digits round in Arabic. */}
          {first >= 0 && (
            <span dir="ltr" className="glowyx [unicode-bidi:isolate-override]">
              {core.map((cell) =>
                cell.column ? (
                  <span
                    key={cell.key}
                    data-count-up-cell=""
                    data-unlit={cell.unlit}
                    style={
                      {
                        "--glowyx-count-up-settle": cell.settle,
                        "--glowyx-count-up-blank": cell.blank,
                      } as CSSProperties
                    }
                    onAnimationEnd={cell === lastCell ? onAnimationEnd : undefined}
                    suppressHydrationWarning
                  >
                    {cell.text}
                    <span
                      data-count-up-reel=""
                      data-reel={cell.column
                        // One row more than it takes, so that no frame falls between reel and text.
                        .map((glyph, row) => (row > cell.settle ? "" : glyph))
                        .join("\n")}
                      suppressHydrationWarning
                    />
                  </span>
                ) : (
                  <span key={cell.key}>{cell.text}</span>
                ),
              )}
            </span>
          )}
          {first >= 0 && outside(cells.slice(first + core.length))}
        </span>
        {/* Spread, because @types/react 18 lacks href and precedence on style; React 19 hoists it. */}
        <style {...{ href: "glowyx-count-up", precedence: "default" }}>{styles}</style>
      </>
    ),
  };

  return useRender({
    defaultTagName: "span",
    render,
    ref: [forwardedRef, ref],
    props: mergeProps<"span">(props, own),
  });
});
