import { mergeProps } from "@base-ui/react/merge-props";
import type { UseRenderComponentProps } from "@base-ui/react/use-render";
import { cn } from "cn";
import { type CSSProperties, forwardRef } from "react";
import { useRender } from "../../hooks/use-render.js";
import { seconds, within } from "../../lib/effect-numbers.js";

const root = "[data-glowyx-animated-underline]";
const control = ":is(a,button,summary,[role=button])";
const able = ":not(:disabled,[aria-disabled=true])";

/** While the link or button around the words, or without one the words themselves, are in the state `now`. */
const during = (now: string, declarations: string) =>
  `${root}[data-variant]:is(${control}${able}${now} *),${root}[data-variant]${able}${now}:not(${control} *){${declarations}}`;
/** A pointer that can hover, for a tap leaves the hover behind, or the keyboard's focus. */
const answered = (declarations: string) =>
  `@media (hover:hover){${during(":hover", declarations)}}${during(":focus-visible", declarations)}`;

const v = (name: string) => `var(--glowyx-animated-underline-${name})`;
const of = (variant: string, declarations: string) =>
  `${root}[data-variant=${variant}]{${declarations}}`;

const color = v("color");
const line = `linear-gradient(${color},${color})`;
/** With the theme's primary and text colours it still has 3:1 on the page: it says that this is a link. */
const faint = `color-mix(in oklab,${color} 70%,transparent)`;
const tint = `color-mix(in oklab,${color} 14%,transparent)`;
/** From nothing at rest to `size` when it is on. */
const grown = (size: string) => `calc(${size}*${v("on")})`;
const time = `${v("time")} cubic-bezier(.4,0,.2,1)`;

/** For where there are no backgrounds: a real underline under what has a line at that moment. */
const lined = `${root}:is([data-variant=retreat],[data-variant=lift],[data-variant=fill],[data-active]){text-decoration:underline}`;

// The line is the background of the inline box. A browser paints that as one long strip, which it cuts
// into the lines of text, so a link on two lines has both underlined, one after the other. One number
// says whether it is on, and sizes and places follow from it: a quick leave turns the line round where it is.
const styles = [
  `${root}{--glowyx-animated-underline-on:0;padding-bottom:calc(var(--glowyx-animated-underline-offset,.04em) + ${v("thick")});background:${line} no-repeat;`,
  `background-size:${grown("100%")} ${v("thick")};background-position:${v("from")} 100%;`,
  `transition:background-size ${time},background-position ${time}}`,
  of("center", "background-position-x:50%"),
  // In at the start and out at the end. The line changes its side while it is still too short to be seen,
  // or, on the way, slides over: a side of its own for each state would let it jump.
  of(
    "through",
    `background-position-x:calc(${v("from")}*${v("on")} + ${v("to")}*(1 - ${v("on")}));transition-duration:${v("time")},calc(${v("time")}*.12)`,
  ),
  // Two lines with a gap, on a strip that moves by one of them: the first leaves, and the other follows it.
  of(
    "retreat",
    `background-image:linear-gradient(90deg,${color} 45%,transparent 0 55%,${color} 0);background-size:calc(100%/.45) ${v("thick")};` +
      `background-position-x:calc(${v("from")}*${v("on")} + ${v("to")}*(1 - ${v("on")}))`,
  ),
  of(
    "lift",
    `background-image:${line},linear-gradient(${faint},${faint});background-size:100% ${grown(`(${v("thick")} + 1px)`)},100% max(1px,${v("thick")}/2)`,
  ),
  of(
    "wave",
    // Each by its own name: Safari long knew no more than the line in the short form, and dropped it whole.
    `background:none;padding-bottom:0;text-decoration-line:underline;text-decoration-style:wavy;text-decoration-thickness:${v("thick")};text-decoration-color:color-mix(in oklab,${color} ${grown("100%")},transparent);` +
      `text-underline-offset:calc(.55em - .3em*${v("on")});text-decoration-skip-ink:none;transition:text-decoration-color ${time},text-underline-offset ${time}`,
  ),
  of(
    "fill",
    `background-image:linear-gradient(${tint},${tint}),linear-gradient(${faint},${faint});background-size:100% ${grown("100%")},100% ${v("thick")};border-radius:.2em`,
  ),
  answered("--glowyx-animated-underline-on:1"),
  `${root}[data-active]{--glowyx-animated-underline-on:1}`,
  // Paper has them if people ask for it, and then there would be two lines.
  `@media print{${root}[data-variant]{background:none}${lined}}`,
  `@media (forced-colors:active){${root}[data-variant]{background:none;text-decoration:none;transition:none}`,
  `${lined}${answered("text-decoration:underline 2px")}}`,
  `@media (prefers-reduced-motion:reduce){${root}{transition:none!important}}`,
].join("");

/** Pixels, and from type of some 32 px on a share of its size. */
const thick = {
  thin: "var(--glowyx-animated-underline-line,max(1px,.035em))",
  medium: "var(--glowyx-animated-underline-line,max(2px,.065em))",
  thick: "var(--glowyx-animated-underline-line,max(4px,.12em))",
};

export interface AnimatedUnderlineOwnProps {
  /**
   * What the line does while the link is hovered or has the keyboard's focus: `"draw"` grows from the
   * start, `"center"` from the middle, `"through"` runs in at the start and out at the end, and `"wave"`
   * swims up. The other three have a line at rest too: `"retreat"` leaves and comes back, `"lift"` gets
   * thicker, `"fill"` rises to a soft background. Default `"draw"`.
   */
  variant?: "draw" | "center" | "through" | "retreat" | "lift" | "wave" | "fill" | undefined;
  /** 1, 2 or 4 px, and more under large type. Default `"thin"`. */
  thickness?: "thin" | "medium" | "thick" | undefined;
  /** Holds the line as it is while hovered, for the page that people are on. Default `false`. */
  active?: boolean | undefined;
  /** The line's colour. `"fill"` thins it for its background. Default: the text's own. */
  color?: string | undefined;
  /** Seconds that the line takes, from 0 to 5. Default `0.3`. */
  duration?: number | undefined;
}

export type AnimatedUnderlineProps = Omit<UseRenderComponentProps<"span">, "ref" | "color"> &
  AnimatedUnderlineOwnProps;

/**
 * An underline that moves while the link or button around it is hovered or has the keyboard's focus.
 * Put it inside the link, or let it be the link with `render`.
 */
export const AnimatedUnderline = forwardRef<HTMLElement, AnimatedUnderlineProps>(
  function AnimatedUnderline(
    {
      variant = "draw",
      thickness = "thin",
      active = false,
      color = "currentColor",
      duration,
      render,
      className,
      style,
      children,
      ...props
    },
    ref,
  ) {
    const own: Record<string, unknown> = {
      "data-glowyx-animated-underline": "",
      "data-variant": variant,
      "data-active": active ? "" : undefined,
      className: cn(
        "glowyx no-underline",
        "[--glowyx-animated-underline-from:0%] [--glowyx-animated-underline-to:100%]",
        "rtl:[--glowyx-animated-underline-from:100%] rtl:[--glowyx-animated-underline-to:0%]",
        className,
      ),
      style: {
        "--glowyx-animated-underline-color": color,
        "--glowyx-animated-underline-thick": thick[thickness] ?? thick.thin,
        "--glowyx-animated-underline-time":
          duration === undefined
            ? "var(--glowyx-animated-underline-duration,0.3s)"
            : seconds(within(duration, 0, 5, 0.3)),
        ...style,
      } as CSSProperties,
      children: (
        <>
          {children}
          {/* Spread, because @types/react 18 lacks href and precedence on style; React 19 hoists it. */}
          <style {...{ href: "glowyx-animated-underline", precedence: "default" }}>{styles}</style>
        </>
      ),
    };

    return useRender({
      defaultTagName: "span",
      render,
      ref,
      props: mergeProps<"span">(props, own),
    });
  },
);
