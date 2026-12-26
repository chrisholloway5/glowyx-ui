import { cn } from "cn";
import { Children, forwardRef, isValidElement, type JSX, type ReactNode } from "react";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { textClasses, textLines } from "../../lib/type-classes.js";

export interface HeadingOwnProps {
  /** Its place in the page's outline, which picks the element, `h1` to `h6`. It isn't the size. Default 2. */
  level?: 1 | 2 | 3 | 4 | 5 | 6 | undefined;
  /** How large it looks. Default: `title-xl` for level 1, `title-lg` for 2, `title-md` for 3, `title-sm` below. */
  size?:
    | "display-lg"
    | "display-md"
    | "display-sm"
    | "title-xl"
    | "title-lg"
    | "title-md"
    | "title-sm"
    | undefined;
  /** Default: the theme's weight for headings, `--glowyx-heading-weight`, or else the one of the size. */
  weight?: "medium" | "semibold" | "bold" | undefined;
  /** The colour. `inherit` takes the one around it, for a filled surface. Default `"default"`. */
  tone?: "default" | "muted" | "primary" | "inherit" | undefined;
  /** Default: as the text around it. */
  align?: "start" | "center" | "end" | undefined;
  /**
   * Where lines break: `balance` makes them equally long, `pretty` leaves no word alone on the last, `wrap`
   * fills each. Default `"balance"`.
   */
  wrap?: "balance" | "pretty" | "wrap" | undefined;
  /**
   * Takes the empty space above the capitals and below the base line away, where the browser can. Not
   * together with `lines`, which cuts at the edge. Default `false`.
   */
  trim?: boolean | undefined;
  /** Cuts it after so many lines, for the eye only. Default: all of them. */
  lines?: number | undefined;
}

export type HeadingProps = HeadingOwnProps & PartProps<"h2">;

const sizes = {
  1: "title-xl",
  2: "title-lg",
  3: "title-md",
  4: "title-sm",
  5: "title-sm",
  6: "title-sm",
} as const satisfies Record<number, HeadingOwnProps["size"]>;

/** What a bundler puts in: a copied file must compile without Node's types. */
declare const process: { env: { NODE_ENV?: string } };

let warned = false;

/** Says once that a heading has no words. */
function warnOfNoWords(level: number) {
  if (warned) return;
  try {
    if (process.env.NODE_ENV === "production") return;
  } catch {
    return;
  }
  warned = true;
  console.warn(
    `Heading: one of level ${level} has no words, so it isn't drawn. A screen reader would stop at it and say nothing.`,
  );
}

const isEmpty = (node: ReactNode) =>
  Children.toArray(node).every((child) => typeof child === "string" && child.trim() === "");

/**
 * A heading. `level` is its place in the page's outline and `size` how large it looks: choose the first by
 * what it stands under, and the second by eye. Without words it draws nothing.
 */
export const Heading = forwardRef<HTMLElement, HeadingProps>(function Heading(
  {
    level = 2,
    size = sizes[level],
    weight,
    tone = "default",
    align,
    wrap = "balance",
    trim = false,
    lines,
    ...props
  },
  ref,
) {
  const { render, children } = props;
  const other = isValidElement<{ children?: ReactNode }>(render) ? render : undefined;
  const clamp = textLines(lines);
  const heading = usePart(
    `h${level}` as "h2" & keyof JSX.IntrinsicElements,
    "heading",
    cn(
      "wrap-break-word min-w-0 [font-family:var(--glowyx-font-heading,var(--font-heading,inherit))] empty:hidden",
      // Only long words are cut, and only by browsers that can be told so: the others would cut any.
      "[hyphenate-limit-chars:14_6_6] supports-[hyphenate-limit-chars:14]:hyphens-auto",
      textClasses({ size, weight, tone, align, wrap, lines, trim: trim && !lines }),
      // The lines of a display are so close that the edge would cut the tails of the last one's letters.
      lines && size.startsWith("display") && "pb-[0.08em]",
    ),
    props,
    ref,
    {
      "data-size": size,
      ...(clamp && { style: clamp }),
      // A plain element that is no heading by itself. What a component draws can't be known here.
      ...(typeof other?.type === "string" &&
        !/^h[1-6]$/.test(other.type) && { role: "heading", "aria-level": level }),
    },
  );
  const drawsItself =
    typeof render === "function" ||
    !isEmpty(other?.props.children) ||
    props.dangerouslySetInnerHTML;
  if (!drawsItself && isEmpty(children)) {
    // An empty text is what a value reads as before it has come. Nothing at all is a slip in the code.
    if (children !== "") warnOfNoWords(level);
    return null;
  }
  return heading;
});
