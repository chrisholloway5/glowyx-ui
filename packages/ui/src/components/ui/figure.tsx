import { cn } from "cn";
import { Children, forwardRef, isValidElement, type ReactNode } from "react";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { linkTo } from "../../lib/script-address.js";
import { unwrapElement } from "../../lib/unwrap-element.js";

export interface FigureOwnProps {
  /**
   * Where the caption stands: under the picture, on its lower edge, or next to it. On a narrow figure
   * the last two go below. Default `"below"`.
   */
  caption?: "below" | "overlay" | "beside" | undefined;
  /**
   * Where a picture narrower than the figure stands, and the words under it. With the caption beside
   * it, the side the picture is on, `"start"` or `"end"`. Default `"start"`.
   */
  align?: "start" | "center" | "end" | undefined;
  /**
   * How far it reaches out of the text: not at all, or as wide as `--glowyx-figure-wide` and
   * `--glowyx-figure-full` say, which the article sets. Without them it is as wide as the text.
   * Default `"text"`.
   */
  width?: "text" | "wide" | "full" | undefined;
}

export type FigureProps = FigureOwnProps & PartProps<"figure">;

/*
 * The figure lays its caption out by selectors for a direct child, and not through a context: a server
 * component has none, and a figure inside a figure keeps its own layout. They weigh as much
 * as one element, so that a class on the caption itself wins.
 */

const alignClasses = {
  start: "",
  center:
    "[:where(&)>:not(br)]:mx-auto [:where(&)>:where([data-slot=figure-caption]):not(br)]:text-center",
  end: "[:where(&)>:not(br)]:ms-auto [:where(&)>:where([data-slot=figure-caption]):not(br)]:text-end",
} as const;

/** Its margins are half of what it is wider than the text, on both sides. */
const widthClasses = {
  text: "mx-0 w-full",
  wide: "mx-[calc((100%-var(--glowyx-figure-wide,100%))/2)] w-(--glowyx-figure-wide,100%)",
  full: "mx-[calc((100%-var(--glowyx-figure-full,100%))/2)] w-(--glowyx-figure-full,100%)",
} as const;

const below =
  "[:where(&)>:where([data-slot=figure-caption]):not(br)]:mt-3 [:where(&)>:where([data-slot=figure-caption]:first-child):not(br)]:mt-0 [:where(&)>:where([data-slot=figure-caption]:first-child):not(br)]:mb-3";

/**
 * A row that breaks by the figure's own width: under 30rem the bases are far too wide for one line,
 * above it they are less than nothing and the shares decide. A container query can't do it, since it
 * never styles the container itself.
 */
const beside = [
  "flex flex-wrap items-end gap-x-6 gap-y-3",
  "[:where(&)>:not(br)]:min-w-0 [:where(&)>:not(br)]:max-w-full [:where(&)>:not(br)]:grow-[5] [:where(&)>:not(br)]:basis-[calc((30rem-100%)*999)]",
  "[:where(&)>:where([data-slot=figure-caption]):not(br)]:grow-[2]",
].join(" ");

/**
 * Only from 30rem on, where the flattest usual picture is over 12rem high, never on paper and never in
 * forced colours, which take the scrim away. A caption too long to leave half of the picture free says
 * so by itself and stays below.
 *
 * White on the scrim has 5.7:1 on a white picture at its first line, and more further down.
 */
const overlay = [
  "@container/figure relative",
  below,
  "not-print:not-forced-colors:@[30rem]/figure:[:where(&)>:where([data-slot=figure-caption]:not([data-long])):not(br)]:absolute not-print:not-forced-colors:@[30rem]/figure:[:where(&)>:where([data-slot=figure-caption]:not([data-long])):not(br)]:inset-x-0 not-print:not-forced-colors:@[30rem]/figure:[:where(&)>:where([data-slot=figure-caption]:not([data-long])):not(br)]:bottom-0",
  "not-print:not-forced-colors:@[30rem]/figure:[:where(&)>:where([data-slot=figure-caption]:not([data-long])):not(br)]:m-0 not-print:not-forced-colors:@[30rem]/figure:[:where(&)>:where([data-slot=figure-caption]:not([data-long])):not(br)]:px-5 not-print:not-forced-colors:@[30rem]/figure:[:where(&)>:where([data-slot=figure-caption]:not([data-long])):not(br)]:pt-14 not-print:not-forced-colors:@[30rem]/figure:[:where(&)>:where([data-slot=figure-caption]:not([data-long])):not(br)]:pb-4",
  "not-print:not-forced-colors:@[30rem]/figure:[:where(&)>:where([data-slot=figure-caption]:not([data-long])):not(br)]:[--glowyx-figure-text:white] not-print:not-forced-colors:@[30rem]/figure:[:where(&)>:where([data-slot=figure-caption]:not([data-long])):not(br)]:bg-[linear-gradient(to_top,rgb(0_0_0/0.8),rgb(0_0_0/0.6)_calc(100%-3.5rem),rgb(0_0_0/0.2)_calc(100%-1.5rem),transparent)]",
  // The corners of our Image, unless it has none.
  "has-[[data-slot=image][data-shape=rounded]]:[:where(&)>:where([data-slot=figure-caption]):not(br)]:rounded-b-xl",
].join(" ");

/**
 * A picture, a chart, a video or a table with its caption. Everything it holds stays as it is; the
 * figure says which words belong to it, and where they stand.
 */
export const Figure = forwardRef<HTMLElement, FigureProps>(function Figure(
  { caption = "below", align = "start", width = "text", ...props },
  ref,
) {
  const isBeside = caption === "beside";
  return usePart(
    "figure",
    "figure",
    cn(
      "max-w-none",
      widthClasses[width],
      isBeside ? beside : caption === "overlay" ? overlay : below,
      isBeside ? align === "end" && "flex-row-reverse" : alignClasses[align],
    ),
    props,
    ref,
    { "data-caption": caption, "data-align": align, "data-width": width },
  );
});

/** What is written in a node, as far as a server can see: not what a component inside it will write. */
function textOf(given: ReactNode): string {
  const node = unwrapElement(given);
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(textOf).join("");
  if (isValidElement<{ children?: ReactNode }>(node)) return textOf(node.props.children);
  return "";
}

/**
 * Two lines on the narrowest figure that has its caption over the picture: with a credit they stay in the
 * lower half of a picture of 21 by 9, the flattest usual one.
 */
const LONGEST_OVERLAY = 140;

/** Letters of Chinese, Japanese and Korean are twice as wide as Latin ones. */
const lengthOf = (text: string) =>
  text.length +
  (text.match(/[\u1100-\u11ff\u2e80-\ud7ff\uf900-\ufaff\uff00-\uff60]/g)?.length ?? 0);

export interface FigureCaptionOwnProps {
  /** Its number in a paper or a manual, such as `"Figure 3"`, before the text. */
  number?: ReactNode | undefined;
}

export type FigureCaptionProps = FigureCaptionOwnProps & PartProps<"figcaption">;

/**
 * The words that say why the picture is here. Put it first or last in the figure, never in a box of its
 * own: only then does the browser name the figure by it. Empty, it draws nothing.
 */
export const FigureCaption = forwardRef<HTMLElement, FigureCaptionProps>(function FigureCaption(
  { number, children, ...props },
  ref,
) {
  const filled = (node: ReactNode) => Children.toArray(node).some((child) => child !== "");
  const hasNumber = filled(number);
  const isLong = lengthOf(textOf(number) + textOf(children)) > LONGEST_OVERLAY;
  const part = usePart(
    "figcaption",
    "figure-caption",
    // empty: for a child that is a component and draws nothing.
    "wrap-break-word min-w-0 text-[color:var(--glowyx-figure-text,--theme(--color-muted-foreground))] text-sm leading-relaxed empty:hidden [&_a]:underline [&_a]:underline-offset-4",
    {
      ...props,
      children: hasNumber ? (
        <>
          <span data-slot="figure-number" className="me-1.5 font-semibold">
            {number}
          </span>{" "}
          {children}
        </>
      ) : (
        children
      ),
    },
    ref,
    { "data-long": isLong ? "" : undefined },
  );
  return hasNumber || filled(children) ? part : null;
});

export interface FigureCreditOwnProps {
  /** Where the licence or the maker is found. The whole credit is then a link. */
  href?: string | undefined;
}

export type FigureCreditProps = FigureCreditOwnProps & PartProps<"small">;

/** Who made the picture and under which licence, on a line of its own in the caption. */
export const FigureCredit = forwardRef<HTMLElement, FigureCreditProps>(function FigureCredit(
  { href, children, ...props },
  ref,
) {
  return usePart(
    "small",
    "figure-credit",
    "mt-1 block text-xs leading-5 first:mt-0",
    {
      ...props,
      children: href ? (
        <a
          data-slot="figure-credit-link"
          {...linkTo(href)}
          className="rounded-sm underline underline-offset-4 focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring"
        >
          {children}
        </a>
      ) : (
        children
      ),
    },
    ref,
  );
});
