"use client";

import { mergeProps } from "@base-ui/react/merge-props";
import type { UseRenderComponentProps } from "@base-ui/react/use-render";
import { cn } from "cn";
import { type CSSProperties, forwardRef, useCallback, useRef, useState } from "react";
import { useAttach } from "../../hooks/use-attach.js";
import { usePointerFollow } from "../../hooks/use-pointer-follow.js";
import { useRender } from "../../hooks/use-render.js";
import { useReveal } from "../../hooks/use-reveal.js";
import { useScrollAnimation } from "../../hooks/use-scroll-animation.js";
import { seconds, within } from "../../lib/effect-numbers.js";
import { cobalt } from "../../lib/glow.js";
import { nearControl } from "../../lib/near-control.js";
import { findScroller, pageOf, placeInView } from "../../lib/scroll-range.js";
import { type TextChildren, textOf } from "../../lib/text-pieces.js";

const root = "[data-glowyx-outline-text]";
const layer = " [data-outline-text-layer]";
const shut = "var(--glowyx-outline-text-shut)";
const open = "var(--glowyx-outline-text-open,inset(-.3em))";
const time = "var(--glowyx-outline-text-duration) cubic-bezier(.45,0,.4,1)";

// The front begins and ends this far outside the box, since slanted letters and tails lean out of it.
const before = "calc(100% + .3em)";
// The lit edge is a narrow band that runs over the front of the ink and out at the other end.
const band = "max(3px,.07em)";

// Left and right as they are: the front runs towards one, and which one is `start` is asked below.
const sides = {
  right: (front: string, back: string) => `inset(-.3em ${front} -.3em ${back})`,
  left: (front: string, back: string) => `inset(-.3em ${back} -.3em ${front})`,
  top: (front: string, back: string) => `inset(${front} -.3em ${back})`,
  bottom: (front: string, back: string) => `inset(${back} -.3em ${front})`,
};
const towards = (side: keyof typeof sides, when: string) => {
  const inset = sides[side];
  return [
    `${root}${when} [data-outline-text-layer=ink]{--glowyx-outline-text-shut:${inset(before, "-.3em")}}`,
    `${root}${when} [data-outline-text-layer=edge]{--glowyx-outline-text-shut:${inset(before, `calc(-.3em - ${band})`)};`,
    `--glowyx-outline-text-open:${inset("-.3em", `calc(100% + .3em - ${band})`)}}`,
  ].join("");
};
const rtl = ":where(:dir(rtl),[dir=rtl],[dir=rtl] *)";

const styles = [
  towards("right", "[data-direction=start]"),
  towards("left", "[data-direction=end]"),
  towards("left", `[data-direction=start]${rtl}`),
  towards("right", `[data-direction=end]${rtl}`),
  towards("top", "[data-direction=up]"),
  towards("bottom", "[data-direction=down]"),
  `[data-outline-text-layer]{clip-path:${open}}`,
  "[data-outline-text-layer]::before{content:attr(data-text)}",
  `${root}[data-empty]${layer}{clip-path:${shut}}`,
  `@keyframes glowyx-outline-text-run{from{clip-path:${shut}}}`,
  "@media (prefers-reduced-motion:no-preference){",
  `${root}:is([data-fill=none],[data-fill=hover])${layer}{transition:clip-path ${time}}}`,
  "@media screen and (prefers-reduced-motion:no-preference) and (forced-colors:none){",
  `${root}[data-fill=view]:not([data-filled])${layer}{animation:glowyx-outline-text-run ${time} var(--glowyx-outline-text-delay) backwards}`,
  `${root}[data-reveal=armed]${layer}{clip-path:${shut}}`,
  `${root}[data-fill=view]:is([data-reveal=armed],[data-reveal=done])${layer}{animation:none}}`,
].join("");

// Apart, because only links and buttons need it.
const hoverStyles = nearControl(`${root}[data-fill=hover]`, `clip-path:${open}`, layer);

// The mask is an em larger all round than the box, or the outer half of the line would be cut off.
const lit = `${root}[data-fill=pointer]:not([data-filled])${layer}`;
const pointerStyles = [
  `${lit}{clip-path:none;mask:radial-gradient(circle var(--glowyx-outline-text-reach,0px) at`,
  " calc(var(--glowyx-outline-text-x,0px) + 1em) calc(var(--glowyx-outline-text-y,0px) + 1em),",
  "#000 35%,transparent) -1em -1em/calc(100% + 2em) calc(100% + 2em) no-repeat no-clip}",
  // An older browser would show all of the ink all the time.
  `@supports not (mask-clip:no-clip){${lit}{display:none}}`,
].join("");

const run: Keyframe[] = [{ clipPath: shut }, { clipPath: open }];

/** The width of the line, in em. It is never less than a pixel. */
const widths = {
  thin: "var(--glowyx-outline-text-line,max(1px,0.012em))",
  medium: "var(--glowyx-outline-text-line,max(1px,0.02em))",
  thick: "var(--glowyx-outline-text-line,max(1px,0.04em))",
};

/**
 * Where on its way through the window the word has to be full: in the middle, or as far as it gets.
 * The last line of a page never comes to the middle, and would stay half empty for good.
 */
function useFullAt(ref: { current: HTMLElement | null }, on: boolean): number {
  const [share, setShare] = useState(0.5);
  const attach = useCallback(
    (element: HTMLElement) => {
      if (!on || typeof ResizeObserver === "undefined") return undefined;
      const view = element.ownerDocument.defaultView ?? window;
      const measure = () => {
        const scroller = findScroller(element, "y");
        const place = placeInView(element, scroller, "y");
        if (!place) return;
        const { scrollHeight, clientHeight } = scroller ?? pageOf(element);
        const left = scrollHeight - clientHeight - place.offset;
        const gone = place.view.start + place.view.size - place.box.start + left;
        const last = gone / (place.view.size + place.box.size);
        // A little sooner, and in steps, so that a pixel more or less starts nothing anew.
        setShare(Math.max(0, Math.min(0.5, Math.floor(last * 100) / 100)));
      };
      // It also calls once at the start.
      const sizes = new ResizeObserver(measure);
      sizes.observe(element);
      sizes.observe(element.ownerDocument.body);
      view.addEventListener("resize", measure);
      return () => {
        sizes.disconnect();
        view.removeEventListener("resize", measure);
      };
    },
    [on],
  );
  useAttach(ref, attach);
  return share;
}

export interface OutlineTextOwnProps {
  /** The words, as plain text. */
  children?: TextChildren | undefined;
  /**
   * When ink runs into the letters: never, once they are seen, while the link or button around them (or
   * they themselves) are hovered or focused, along with the scrolling, or in a round patch near the
   * pointer. Default `"none"`.
   */
  fill?: "none" | "view" | "hover" | "scroll" | "pointer" | undefined;
  /**
   * Keeps the letters full whatever `fill` says, as for the current item of a menu. With `fill="none"`
   * the ink runs in and out as this changes. Default `false`.
   */
  filled?: boolean | undefined;
  /** The way the ink runs: along the line or against it, up or down. Default `"start"`, from its start. */
  direction?: "start" | "end" | "up" | "down" | undefined;
  /** How heavy the line is. It grows with the type and is never under a pixel. Default `"medium"`. */
  thickness?: "thin" | "medium" | "thick" | undefined;
  /**
   * The colour inside the empty letters: that of what they stand on. Default the page's background.
   * With `"transparent"` the lines show that cross inside the letters of many fonts.
   */
  surface?: string | undefined;
  /** The colour of the line and the ink. Default the text's own. */
  color?: string | undefined;
  /** With `fill="pointer"`, how far the ink reaches from the pointer, in px. Default `120`. */
  reach?: number | undefined;
  /** Seconds the ink takes to run in with `view` and `hover`, or as `filled` changes. Default `0.8`. */
  duration?: number | undefined;
  /** With `fill="view"`, seconds to wait before it starts. Default `0`. */
  delay?: number | undefined;
  /** With `fill="view"`, runs again each time the words come back into view. Default `false`: once. */
  replay?: boolean | undefined;
}

export type OutlineTextProps = Omit<UseRenderComponentProps<"span">, "ref" | "children" | "color"> &
  OutlineTextOwnProps;

/**
 * Large words drawn as clean contours, which ink can fill: on view, on hover, by scrolling or near the
 * pointer. Put it inside the heading or link, or make it the heading with `render={<h1 />}`.
 */
export const OutlineText = forwardRef<HTMLElement, OutlineTextProps>(function OutlineText(
  {
    children,
    fill = "none",
    filled,
    direction = "start",
    thickness = "medium",
    surface = "var(--background, Canvas)",
    color,
    reach = 120,
    duration = 0.8,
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
  const ink = useRef<HTMLSpanElement>(null);
  const edge = useRef<HTMLSpanElement>(null);
  const nothing = useRef<HTMLElement>(null);
  const text = textOf(children);
  const does = (what: OutlineTextOwnProps["fill"]) => fill === what && !filled;

  const [state, settle] = useReveal(does("view") ? ref : nothing, { replay });

  const scrolls = does("scroll");
  const to = useFullAt(ref, scrolls);
  const way = { subject: ref, from: to * 0.3, to, disabled: !scrolls };
  useScrollAnimation(ink, run, way);
  useScrollAnimation(edge, run, way);

  const wide = within(reach, 0, 2000, 120);
  usePointerFollow(
    does("pointer") ? ref : nothing,
    ({ x, y, presence }) => {
      const own = ink.current?.style;
      own?.setProperty("--glowyx-outline-text-x", `${x.toFixed(1)}px`);
      own?.setProperty("--glowyx-outline-text-y", `${y.toFixed(1)}px`);
      own?.setProperty("--glowyx-outline-text-reach", `${(wide * presence).toFixed(1)}px`);
    },
    { reach: wide },
  );

  // Without ink it stays an ordinary inline element, which breaks into lines with the words around it.
  const inked = (fill !== "none" || filled !== undefined) && text.trim() !== "";
  // The inside covers half of the line. Where nothing covers it, half of the width will do.
  const half = surface === "transparent" ? 1 : 2;
  // The same box and the same words, so its lines break where those below it do.
  const over =
    "glowyx pointer-events-none absolute inset-0 select-none p-[inherit] [-webkit-text-fill-color:currentColor] forced-colors:hidden print:hidden";

  const own: Record<string, unknown> = {
    "data-glowyx-outline-text": "",
    "data-fill": fill,
    "data-direction": direction,
    "data-filled": filled ? "" : undefined,
    "data-empty": does("none") || does("hover") ? "" : undefined,
    "data-reveal": does("view") && state !== "auto" ? state : undefined,
    className: cn(
      "glowyx [-webkit-text-fill-color:var(--glowyx-outline-text-surface)] [-webkit-text-stroke:var(--glowyx-outline-text-stroke)_currentColor] [paint-order:stroke_fill]",
      "selection:[-webkit-text-fill-color:currentColor]",
      "forced-colors:[-webkit-text-fill-color:currentColor] forced-colors:[-webkit-text-stroke:0]",
      // Paper is white whatever the theme. Browsers darken pale text there, the inside too.
      "print:[-webkit-text-fill-color:white] print:[-webkit-text-stroke-color:black] print:[print-color-adjust:exact]",
      inked && "relative inline-block [text-decoration:inherit]",
      className,
    ),
    style: {
      color,
      "--glowyx-outline-text-surface": surface,
      "--glowyx-outline-text-stroke": `calc(${widths[thickness]} * ${half})`,
      "--glowyx-outline-text-duration": seconds(duration),
      "--glowyx-outline-text-delay": seconds(delay),
      ...style,
    } as CSSProperties,
    children: inked ? (
      <>
        {text}
        <span
          ref={ink}
          data-outline-text-layer="ink"
          data-text={text}
          aria-hidden="true"
          className={over}
          onAnimationEnd={settle}
        />
        {fill !== "pointer" && (
          <span
            ref={edge}
            data-outline-text-layer="edge"
            data-text={text}
            aria-hidden="true"
            className={over}
            style={{ color: cobalt }}
          />
        )}
        {/* Spread, because @types/react 18 lacks href and precedence on style; React 19 hoists it. */}
        <style {...{ href: "glowyx-outline-text", precedence: "default" }}>{styles}</style>
        {fill === "hover" && (
          <style {...{ href: "glowyx-outline-text-hover", precedence: "default" }}>
            {hoverStyles}
          </style>
        )}
        {fill === "pointer" && (
          <style {...{ href: "glowyx-outline-text-pointer", precedence: "default" }}>
            {pointerStyles}
          </style>
        )}
      </>
    ) : (
      text
    ),
  };

  return useRender({
    defaultTagName: "span",
    render,
    ref: [forwardedRef, ref],
    // Own props last, so nothing can take the place of the words and their ink.
    props: mergeProps<"span">(props, own),
  });
});
