import { cn } from "cn";
import { Children, forwardRef, type ReactNode } from "react";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { textClasses } from "../../lib/type-classes.js";

export interface IconTextOwnProps {
  /** The drawing. Screen readers skip it: see `iconLabel`. Without one the words stand alone, with no gap. */
  icon?: ReactNode | undefined;
  /** Before or after the words, in the direction they are read. Default `"start"`. */
  iconSide?: "start" | "end" | undefined;
  /**
   * What the icon is centred on when the words take several lines: the first one, or all of them. Default
   * `"first-line"`. Inside a sentence it makes no difference.
   */
  valign?: "first-line" | "center" | undefined;
  /** The room between the two, which grows with the text. Default `"normal"`. */
  gap?: "tight" | "normal" | undefined;
  /** The colour of the icon alone. Default `"inherit"`, that of the words. */
  iconTone?: "inherit" | "muted" | "primary" | "success" | "warning" | "error" | undefined;
  /**
   * `text` is a little larger than the letters, `large` half as large again, for a line and its detail. `own`
   * is the size the drawing brings. Default `"text"`.
   */
  iconSize?: "text" | "large" | "own" | undefined;
  /** What the icon says, when the words don't say it. Screen readers read it before them. */
  iconLabel?: string | undefined;
  /** A row of its own, or `inline` in a sentence, where the icon stays with the word beside it. Default `"block"`. */
  layout?: "block" | "inline" | undefined;
}

export type IconTextProps = IconTextOwnProps & PartProps<"span">;

/** What a bundler puts in: a copied file must compile without Node's types. */
declare const process: { env: { NODE_ENV?: string } };

let warned = false;

/** Says once that an icon has no words beside it. */
function warnOfNoWords() {
  if (warned) return;
  try {
    if (process.env.NODE_ENV === "production") return;
  } catch {
    return;
  }
  warned = true;
  console.warn(
    "IconText: there are no words beside the icon, and screen readers skip an icon. For something to press use an IconButton, or else give the drawing a name of its own.",
  );
}

const iconSizes = {
  text: "[&_:is(svg,img)]:size-(--glowyx-icon-text-icon-size,1.1em)",
  large: "[&_:is(svg,img)]:size-(--glowyx-icon-text-icon-size,1.5em)",
  own: "",
} as const;

/** At the drawing and not around the joiner, which is drawn with the words, on whichever side they are. */
const inlineGaps = {
  start: {
    tight: "*:me-(--glowyx-icon-text-gap,0.2em)",
    normal: "*:me-(--glowyx-icon-text-gap,0.35em)",
  },
  end: {
    tight: "*:ms-(--glowyx-icon-text-gap,0.2em)",
    normal: "*:ms-(--glowyx-icon-text-gap,0.35em)",
  },
} as const;

/** Words with an icon beside them. Size, weight and colour are those of the text around it. */
export const IconText = forwardRef<HTMLElement, IconTextProps>(function IconText(
  {
    icon,
    iconSide = "start",
    valign = "first-line",
    gap = "normal",
    iconTone = "inherit",
    iconSize = "text",
    iconLabel,
    layout = "block",
    children,
    ...props
  },
  ref,
) {
  const hasIcon = icon != null && typeof icon !== "boolean" && icon !== "";
  const inline = layout === "inline";
  // An empty text is what a value reads as before it has come. Nothing at all is a slip in the code.
  if (hasIcon && !iconLabel && Children.toArray(children).length === 0) warnOfNoWords();

  const drawing = hasIcon && (
    <span
      aria-hidden="true"
      data-slot="icon-text-icon"
      className={cn(
        "select-none [&_[data-flip]]:rtl:-scale-x-100",
        iconTone !== "inherit" && textClasses({ tone: iconTone }),
        iconSizes[iconSize],
        inline
          ? // `middle` is that of the small letters.
            [
              "whitespace-nowrap [&_:is(svg,img)]:inline-block [&_:is(svg,img)]:align-middle",
              inlineGaps[iconSide][gap],
            ]
          : [
              "inline-flex shrink-0 items-center",
              // As high as one line, so that its middle is that of the first line, at any size.
              valign === "center" ? "self-center" : "h-[1.5em] supports-[height:1lh]:h-[1lh]",
            ],
      )}
    >
      {/* A word joiner: no line ends between it and the letter on its other side. */}
      {inline && iconSide === "end" && "\u2060"}
      {typeof icon === "object" ? icon : <span>{icon}</span>}
      {inline && iconSide === "start" && "\u2060"}
    </span>
  );

  return usePart(
    "span",
    "icon-text",
    cn(
      // Relative for the hidden words, which would otherwise escape a scrolling container.
      "relative",
      inline
        ? // Apart from the order of the words around it: an English name on an Arabic page would otherwise
          // take the icon to its other side, and leave the gap where it was.
          "wrap-break-word [unicode-bidi:isolate]"
        : [
            "flex min-w-0 items-start",
            gap === "tight"
              ? "gap-(--glowyx-icon-text-gap,0.25em)"
              : "gap-(--glowyx-icon-text-gap,0.45em)",
          ],
    ),
    {
      ...props,
      children: (
        <>
          {hasIcon && iconLabel && (
            <span data-slot="icon-text-label" className="sr-only">
              {/* A space that no browser drops at the end of a box, so that the words don't run together. */}
              {`${iconLabel}\u00a0`}
            </span>
          )}
          {iconSide === "start" && drawing}
          {inline ? (
            children
          ) : (
            <span data-slot="icon-text-words" className="wrap-anywhere min-w-0">
              {children}
            </span>
          )}
          {iconSide === "end" && drawing}
        </>
      ),
    },
    ref,
    { "data-layout": layout },
  );
});
