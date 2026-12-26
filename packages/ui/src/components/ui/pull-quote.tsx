import { cn } from "cn";
import {
  type ForwardedRef,
  forwardRef,
  isValidElement,
  type JSX,
  type ReactNode,
  version,
} from "react";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { textClasses } from "../../lib/type-classes.js";
import type { TextStyle } from "../../lib/type-scale.js";
import { unwrapElement } from "../../lib/unwrap-element.js";

export interface PullQuoteOwnProps {
  /**
   * Where it stands: across the column, at the side with the text flowing around it, or `wide`, reaching out
   * of the column on both sides where there is room. Default `"none"`, across.
   */
  side?: "none" | "start" | "end" | "wide" | undefined;
  /** Its size. At a side it is one step smaller, and one more when it is long. Default `"md"`. */
  size?: "md" | "lg" | "xl" | undefined;
  /** What marks it: nothing, lines above and below, a bar at its start, or a large quotation mark. Default `"plain"`. */
  variant?: "plain" | "lines" | "bar" | "mark" | undefined;
  /**
   * Whether the sentence also stands in the text. Then screen readers, search engines and the clipboard leave
   * it out, or people would get it twice. Default `true`.
   */
  repeats?: boolean | undefined;
  /** Who said it, or where. Drawn with `repeats={false}` only: in the text, the sentence has its source. */
  source?: ReactNode | undefined;
  /** What a screen reader calls it with `repeats={false}`. Default `"Quote"`. */
  label?: string | undefined;
}

export type PullQuoteProps = PullQuoteOwnProps & PartProps<"aside">;

/** From small to large. A quote begins at 2, 3 or 4 and goes down a step at a side, and one when it is long. */
const steps = [
  "title-md",
  "title-lg",
  "title-xl",
  "display-sm",
  "display-md",
] as const satisfies readonly TextStyle[];
const first = { md: 2, lg: 3, xl: 4 } as const;

/** More than this many characters are a paragraph, which would fill the screen in the size of a title. */
const LONG = 140;

// The width of the container decides, without a container query, which would need an element around it: in a
// container under 40rem the bracket is a large positive number, and the box is as wide as the column. From
// 40rem on it is negative, and the box takes the least width, beside at least 28 characters of text.
const besides =
  "my-[clamp(0.375rem,calc((40rem-100%)*999),2rem)] w-[clamp(var(--glowyx-pull-quote-width,44%),calc((40rem-100%)*999),100%)]";

const sideClasses = {
  none: "my-8",
  start: `float-start me-[clamp(0px,calc((100%-40rem)*999),2rem)] ${besides}`,
  end: `float-end ms-[clamp(0px,calc((100%-40rem)*999),2rem)] ${besides}`,
  // Half of what is free around the column, in the nearest container or else the window, but for a margin.
  wide: "mx-[calc(-1*clamp(0px,calc((100cqi-100%)/2-1.5rem),5rem))] my-10",
} as const;

const variantClasses = {
  plain: "",
  lines:
    "border-border border-y py-6 before:absolute before:start-0 before:-top-px before:w-12 before:border-(color:--glowyx-pull-quote-fill,--theme(--color-primary)) before:border-t-(length:--glowyx-pull-quote-line,2px) after:absolute after:start-0 after:-bottom-px after:w-12 after:border-(color:--glowyx-pull-quote-fill,--theme(--color-primary)) after:border-b-(length:--glowyx-pull-quote-line,2px)",
  bar: "border-(color:--glowyx-pull-quote-fill,--theme(--color-primary)) border-s-(length:--glowyx-pull-quote-line,4px) ps-6",
  mark: "pt-3",
} as const;

/** The words in what was passed as children, to know how many there are and how they begin. */
function wordsIn(given: ReactNode): string {
  const node = unwrapElement(given);
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(wordsIn).join("");
  if (!isValidElement<{ children?: ReactNode }>(node)) return "";
  return wordsIn(node.props.children);
}

/** React 18 writes an attribute it doesn't know as it is, and 19 knows this one. */
const outOfReach = { inert: Number.parseInt(version, 10) < 19 ? "" : true } as object;

/**
 * A sentence of an article, shown large beside or between its paragraphs. For the words of somebody else use
 * Blockquote.
 */
export const PullQuote = forwardRef<HTMLElement, PullQuoteProps>(function PullQuote(
  {
    side = "none",
    size = "md",
    variant = "plain",
    repeats = true,
    source,
    label = "Quote",
    children,
    ...props
  },
  ref,
) {
  const words = wordsIn(children).trim();
  const smaller = Number(side === "start" || side === "end") + Number(words.length > LONG);
  const body = (
    <>
      {variant === "mark" && (
        <svg
          data-slot="pull-quote-mark"
          aria-hidden="true"
          viewBox="0 0 40 32"
          className="absolute start-0 top-0 -z-1 h-16 w-20 fill-current text-(color:--glowyx-pull-quote-fill,--theme(--color-primary))/15 forced-colors:hidden rtl:-scale-x-100"
        >
          <path d="M16 0C6 3 0 11 0 21c0 7 4 11 9 11s8-4 8-8-3-8-8-8c-1 0-2 0-2 .4C7.6 11 11 6 17 3.5zM38 0C28 3 22 11 22 21c0 7 4 11 9 11s8-4 8-8-3-8-8-8c-1 0-2 0-2 .4C29.6 11 33 6 39 3.5z" />
        </svg>
      )}
      <p
        data-slot="pull-quote-text"
        className={cn(
          textClasses({ size: steps[first[size] - smaller] ?? "title-md", wrap: "balance" }),
          "wrap-break-word m-0 [font-family:var(--glowyx-font-heading,var(--font-heading,inherit))]",
          // An opening mark hangs in the margin, so that the first letters stand below each other.
          /^["“”„«»‘’‚‹「『]/.test(words) && "-indent-[0.45em]",
          size === "xl" &&
            "[text-shadow:0_0_1.2em_color-mix(in_oklab,var(--glow-1)_calc(var(--glow-dark,0)*30%),transparent)]",
        )}
      >
        {children}
      </p>
      {!repeats && source != null && source !== false && (
        <p
          data-slot="pull-quote-source"
          className="wrap-break-word m-0 mt-3 text-muted-foreground text-sm"
        >
          {source}
        </p>
      )}
    </>
  );
  return usePart(
    // Search engines take data-nosnippet on a div, a span and a section, but not on an aside.
    (repeats ? "div" : "aside") as "aside" & keyof JSX.IntrinsicElements,
    "pull-quote",
    cn(
      // After another one it begins below it, and never stands beside it.
      "not-prose relative isolate clear-both box-border break-inside-avoid text-foreground",
      sideClasses[side],
      variantClasses[variant],
      repeats && "select-none",
    ),
    { ...props, children: body },
    ref as ForwardedRef<HTMLElement>,
    {
      "data-side": side,
      "data-variant": variant,
      "data-size": size,
      ...(repeats
        ? { "aria-hidden": true, "data-nosnippet": "", ...outOfReach }
        : { "aria-label": label }),
    },
  );
});
