import { mergeProps } from "@base-ui/react/merge-props";
import type { UseRenderComponentProps } from "@base-ui/react/use-render";
import { cn } from "cn";
import { ArrowRight } from "lucide-react";
import { type CSSProperties, forwardRef, type ReactNode } from "react";
import { useRender } from "../../hooks/use-render.js";
import { seconds, within } from "../../lib/effect-numbers.js";
import { textCopies } from "../../lib/text-copies.js";
import { type TextChildren, textOf, textPieces } from "../../lib/text-pieces.js";

const root = "[data-glowyx-hover-swap]";
const control = ":is(a,button,summary,[role=button])";
const able = ":not(:disabled,[aria-disabled=true])";

/** While the link or button around it, or without one the words themselves, are in the state `now`. */
const during = (now: string) =>
  `${root}:is(${control}${able}${now} *),${root}${now}:not(${control} *){--glowyx-hover-swap-on:1}`;

/** Its own height or width, and the room that the fade has on both sides. */
const step = (way: string, share: string) => `calc(var(--glowyx-hover-swap-${way})*${share})`;
const move = (share: string) => `transform:translate(${step("x", share)},${step("y", share)})`;

// One number says whether it has rolled, and every piece works out its place from it. So a quick leave
// turns each piece round where it is.
const styles = [
  `${root}{--glowyx-hover-swap-on:0}`,
  // An icon stands beside its word as it does in the button, and the shorter line where the longer one is.
  `${root},[data-hover-swap-clip],[data-hover-swap-piece],[data-hover-swap-next],[data-hover-swap-words]`,
  "{justify-content:inherit;gap:inherit;text-decoration:inherit}",
  // A box that cuts by a mask keeps its baseline, which one with overflow would lose. The fade lies
  // in the outer half of the padding, clear of the tails that hang out of a tight line, and the margin
  // takes that padding back. The mask hides the line that waits beside the first one, and `contain` keeps
  // it from making the page wider.
  "[data-hover-swap-clip]{box-sizing:border-box;position:relative;contain:paint;padding:.3em .15em;margin:-.3em -.15em;",
  "--glowyx-hover-swap-edge:#000 .15em,#000 calc(100% - .15em),transparent;",
  "-webkit-mask-image:linear-gradient(transparent,var(--glowyx-hover-swap-edge));",
  "mask-image:linear-gradient(transparent,var(--glowyx-hover-swap-edge))}",
  "[data-hover-swap-clip=x]{-webkit-mask-image:linear-gradient(90deg,transparent,var(--glowyx-hover-swap-edge));",
  "mask-image:linear-gradient(90deg,transparent,var(--glowyx-hover-swap-edge))}",
  "[data-hover-swap-piece],[data-hover-swap-next],[data-hover-swap-arrow],[data-hover-swap-words]",
  "{transition:transform var(--glowyx-hover-swap-time) cubic-bezier(.3,.7,.3,1) var(--glowyx-hover-swap-wait,0s),",
  "opacity var(--glowyx-hover-swap-time) ease-out}",
  `[data-hover-swap-piece]{position:relative;${move("var(--glowyx-hover-swap-on)*(100% + .45em)")}}`,
  `[data-hover-swap-next]{${move("(var(--glowyx-hover-swap-on) - 1)*(100% + .45em)")}}`,
  // The same words once more, as CSS: nobody reads or copies them twice.
  "[data-hover-swap-piece][data-text]::after{content:attr(data-text);position:absolute;inset:0;",
  `${move("-1*(100% + .45em)")}}`,
  // At rest the words stand in the middle of the room that they share with the arrow.
  "[data-hover-swap-words]{transform:translateX(calc(var(--glowyx-hover-swap-side)*(1 - var(--glowyx-hover-swap-on))*.75em))}",
  "[data-hover-swap-arrow]{margin-inline-start:var(--glowyx-hover-swap-gap,.5em);opacity:var(--glowyx-hover-swap-on);",
  "transform:translateX(calc(var(--glowyx-hover-swap-side)*(var(--glowyx-hover-swap-on) - 1)*.75em))}",
  "@media screen and (prefers-reduced-motion:no-preference){",
  // A tap leaves no hover behind.
  `@media (hover:hover){${during(":hover")}}${during(":focus-visible")}}`,
].join("");

/** Which way the words go: across, and down. */
const ways = { up: [0, -1], down: [0, 1], start: [-1, 0], end: [1, 0] } as const;

/** Two letters are this far apart at most, and the last one starts no later than `longest`. */
const between = 0.015;
const longest = 0.24;

/** Words, as far as they can be cut into letters or repeated by CSS. */
function plainText(children: ReactNode): string | undefined {
  if (typeof children === "string" || typeof children === "number") return String(children);
  const plain =
    Array.isArray(children) &&
    children.every((child) => typeof child === "string" || typeof child === "number");
  return plain ? textOf(children as TextChildren) : undefined;
}

export interface HoverSwapOwnProps {
  /**
   * What comes in: words, or an icon with words. Touch screens and screen readers never get it, so it
   * may not say more than the children do. Default: the children once more.
   */
  to?: ReactNode | undefined;
  /** Which way both roll. Default `"up"`. */
  direction?: "up" | "down" | "start" | "end" | undefined;
  /**
   * Rolls all at once, or one letter after another. By letter goes with plain text that rolls up or down
   * and has no `to`. Anything else rolls whole. Default `"whole"`.
   */
  by?: "whole" | "letter" | undefined;
  /** Slides an arrow in after the words, which make room for it, instead of rolling them. Default `false`. */
  arrow?: boolean | undefined;
  /** How long the roll takes, in seconds, from 0 to 5. Default `0.3`. */
  duration?: number | undefined;
}

export type HoverSwapProps = Omit<UseRenderComponentProps<"span">, "ref"> & HoverSwapOwnProps;

/**
 * Words of a button or link that roll over to a second line while it is hovered or has the keyboard's
 * focus. It keeps the width of the longer line, so the button never changes its size.
 */
export const HoverSwap = forwardRef<HTMLElement, HoverSwapProps>(function HoverSwap(
  {
    to,
    direction = "up",
    by = "whole",
    arrow = false,
    duration,
    render,
    className,
    style,
    children,
    ...props
  },
  ref,
) {
  const [x, y] = ways[direction] ?? ways.up;
  const text = plainText(children);
  const other = to !== undefined && to !== null && typeof to !== "boolean" && to !== "";
  const clip = x === 0 ? "y" : "x";
  const side = "glowyx col-start-1 row-start-1 flex min-w-0 items-center";
  let content: ReactNode;
  let shape = "inline-grid max-w-full";

  const pieces =
    by === "letter" && text !== undefined && !other && x === 0 ? textPieces(text) : undefined;

  if (arrow) {
    shape = "inline-flex max-w-full items-center";
    content = (
      <>
        <span data-hover-swap-words="" className="glowyx min-w-0">
          {children}
        </span>
        <span data-hover-swap-arrow="" aria-hidden="true" className="glowyx shrink-0">
          <ArrowRight data-slot="hover-swap-icon" className="block size-[1em] rtl:rotate-180" />
        </span>
      </>
    );
  } else if (pieces && !pieces.inline && text !== undefined) {
    const { parts } = pieces;
    const count = parts.reduce(
      (sum, part) => sum + (typeof part === "string" ? 0 : part.letters.length),
      0,
    );
    const apart = Math.min(between, longest / Math.max(1, count - 1));
    let at = 0;
    shape = "relative inline-block max-w-full";
    content = textCopies({
      text,
      piece: "hover-swap",
      // Nothing in it runs from right to left, or it would roll whole.
      ltr: true,
      children: parts.map((part, i) =>
        typeof part === "string" ? (
          part
        ) : (
          // Each word cuts for itself, so that a second line doesn't show the first one's twin.
          <span
            // biome-ignore lint/suspicious/noArrayIndexKey: a word is its place in the text
            key={i}
            data-hover-swap-clip={clip}
            className="glowyx inline-block whitespace-nowrap"
          >
            {part.letters.map((letter, l) => (
              <span
                // biome-ignore lint/suspicious/noArrayIndexKey: a letter is its place in the word
                key={l}
                data-hover-swap-piece=""
                data-text={letter}
                className="glowyx inline-block"
                style={{ "--glowyx-hover-swap-wait": seconds(at++ * apart) } as CSSProperties}
              >
                {letter}
              </span>
            ))}
          </span>
        ),
      ),
    });
  } else {
    content = (
      <span data-hover-swap-clip={clip} className="glowyx grid min-w-0">
        {text !== undefined && !other ? (
          <span data-hover-swap-piece="" data-text={text} className="glowyx min-w-0">
            {text}
          </span>
        ) : (
          <>
            <span data-hover-swap-piece="" className={side}>
              {children}
            </span>
            <span data-hover-swap-next="" aria-hidden="true" className={cn(side, "select-none")}>
              {other ? to : children}
            </span>
          </>
        )}
      </span>
    );
  }

  const own: Record<string, unknown> = {
    "data-glowyx-hover-swap": "",
    className: cn(
      "glowyx [--glowyx-hover-swap-side:1] rtl:[--glowyx-hover-swap-side:-1]",
      shape,
      className,
    ),
    style: {
      "--glowyx-hover-swap-time":
        duration === undefined
          ? "var(--glowyx-hover-swap-duration,0.3s)"
          : seconds(within(duration, 0, 5, 0.3)),
      "--glowyx-hover-swap-x": x === 0 ? 0 : `calc(${x} * var(--glowyx-hover-swap-side))`,
      "--glowyx-hover-swap-y": y,
      ...style,
    } as CSSProperties,
    children: (
      <>
        {content}
        {/* Spread, because @types/react 18 lacks href and precedence on style; React 19 hoists it. */}
        <style {...{ href: "glowyx-hover-swap", precedence: "default" }}>{styles}</style>
      </>
    ),
  };

  return useRender({ defaultTagName: "span", render, ref, props: mergeProps<"span">(props, own) });
});
