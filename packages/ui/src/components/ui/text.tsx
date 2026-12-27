import { cn } from "cn";
import { Children, Fragment, forwardRef, isValidElement, type ReactNode } from "react";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { textClasses, textLines } from "../../lib/type-classes.js";

type TextSize = "lead" | "body-lg" | "body" | "body-sm" | "label" | "caption" | "eyebrow";

export interface TextOwnProps {
  /**
   * A text style: its size with the line height, letter spacing and weight that belong to it. Default: that
   * of the text around it.
   */
  size?: TextSize | undefined;
  /** Instead of the weight that belongs to `size`. */
  weight?: "normal" | "medium" | "semibold" | "bold" | undefined;
  /**
   * The colour. `inherit` takes the one around it, for a filled surface. Default: `muted` for `lead` and
   * `eyebrow`, and the colour around it for the others.
   */
  tone?: "default" | "muted" | "primary" | "success" | "warning" | "error" | "inherit" | undefined;
  /** With `measure`, the lines are moved to that side as well. Default: as the text around it. */
  align?: "start" | "center" | "end" | undefined;
  /**
   * Where lines break: `pretty` leaves no word alone on the last, `balance` makes them equally long. Default:
   * `pretty` for `lead` and the three sizes of body text, and as around it for the others.
   */
  wrap?: "wrap" | "balance" | "pretty" | "nowrap" | undefined;
  /** Figures: `tabular` are all of one width, for columns; `oldstyle` have tails, for running text. */
  numbers?: "tabular" | "oldstyle" | undefined;
  /** Cuts the text after so many lines, for the eye only. Default: all of them. */
  lines?: number | undefined;
  /**
   * How long a line may get: 45, 65 or 80 characters, or a number of your own. The widths are those of the
   * figure 0, and most letters are a little narrower. Default: as wide as there is room.
   */
  measure?: "narrow" | "normal" | "wide" | number | undefined;
  /**
   * For what people have typed, such as a name: it runs in its own direction and leaves the order of the
   * words around it alone. Default `false`.
   */
  isolate?: boolean | undefined;
}

export type TextProps = TextOwnProps & PartProps<"p">;

const toneOf: { [Size in TextSize]?: "muted" } = { lead: "muted", eyebrow: "muted" };
const wrapOf: { [Size in TextSize]?: "pretty" } = {
  lead: "pretty",
  "body-lg": "pretty",
  body: "pretty",
  "body-sm": "pretty",
};

const measures = {
  narrow: "max-w-[45ch]",
  normal: "max-w-[65ch]",
  wide: "max-w-[80ch]",
} as const;

/** What a bundler puts in: a copied file must compile without Node's types. */
declare const process: { env: { NODE_ENV?: string } };

function inDevelopment(): boolean {
  try {
    return process.env.NODE_ENV !== "production";
  } catch {
    return false;
  }
}

const blocks =
  /^(address|article|aside|blockquote|details|div|dl|fieldset|figure|footer|form|h[1-6]|header|hr|main|nav|ol|p|pre|section|table|ul)$/;

/** The name of the first element that ends a paragraph, as far as it can be seen from here. */
function blockIn(node: ReactNode): string | undefined {
  for (const child of Children.toArray(node)) {
    if (!isValidElement<{ children?: ReactNode }>(child)) continue;
    const { type, props } = child;
    if (typeof type === "string" && blocks.test(type)) return type;
    const inner =
      typeof type === "string" || type === Fragment ? blockIn(props.children) : undefined;
    if (inner) return inner;
  }
}

let warned = false;

/**
 * A paragraph, or a line or word with `render={<span />}`, in one of the theme's text styles. Without props it
 * looks like the text around it.
 */
export const Text = forwardRef<HTMLElement, TextProps>(function Text(
  { size, weight, tone, align, wrap, numbers, lines, measure, isolate = false, ...props },
  ref,
) {
  const { render, children } = props;
  if (!warned && inDevelopment() && (!render || (isValidElement(render) && render.type === "p"))) {
    const block = blockIn(children);
    if (block) {
      warned = true;
      console.warn(
        `Text: it is a <p>, and a <${block}> in it ends the paragraph, so the page isn't what React wrote. Pass render={<div />}.`,
      );
    }
  }

  const colour = tone ?? (size && toneOf[size]);
  const count = typeof measure === "number" && measure >= 1 ? measure : undefined;
  const limit =
    typeof measure === "string"
      ? measures[measure]
      : count && "max-w-[calc(var(--glowyx-text-measure)*1ch)]";
  const variables = {
    ...textLines(lines),
    ...(count && { "--glowyx-text-measure": count }),
  };
  return usePart(
    "p",
    "text",
    cn(
      "wrap-break-word min-w-0",
      textClasses({
        size,
        weight,
        tone: colour,
        align,
        wrap: wrap ?? (size && wrapOf[size]),
        numbers,
        lines,
      }),
      // Capitals take the accents of Greek words away, and with them what some of them mean.
      size === "eyebrow" && "uppercase [&:lang(el)]:normal-case",
      limit,
      // Short lines in the middle of a box that itself stands at the side would be in the middle of nothing.
      limit && align === "center" && "mx-auto",
      limit && align === "end" && "ms-auto",
      isolate && "[unicode-bidi:isolate]",
    ),
    props,
    ref,
    {
      "data-size": size,
      "data-tone": colour,
      ...(isolate && { dir: "auto" }),
      ...(Object.keys(variables).length > 0 && { style: variables }),
    },
  );
});
