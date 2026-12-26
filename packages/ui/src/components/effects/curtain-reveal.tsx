"use client";

import { mergeProps } from "@base-ui/react/merge-props";
import type { UseRenderComponentProps } from "@base-ui/react/use-render";
import { cn } from "cn";
import {
  createContext,
  forwardRef,
  type Ref,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
} from "react";
import { useAttach } from "../../hooks/use-attach.js";
import { useFocusInSight } from "../../hooks/use-focus-in-sight.js";
import { useIsomorphicLayoutEffect } from "../../hooks/use-isomorphic-layout-effect.js";
import { useRender } from "../../hooks/use-render.js";
import { useScrollAnimation } from "../../hooks/use-scroll-animation.js";
import { useScrollProgress } from "../../hooks/use-scroll-progress.js";
import { useStableCallback } from "../../hooks/use-stable-callback.js";
import { findScroller, placeInView, rangeProgress } from "../../lib/scroll-range.js";

const front = "[data-curtain-reveal-front]";
const back = "[data-curtain-reveal-back]";
const shade = "[data-curtain-reveal-shade]";
const bar = "var(--glowyx-sticky-top,var(--glowyx-inset-top,0px))";
const radius = "var(--glowyx-curtain-reveal-radius,2.5rem)";
const rim =
  "var(--glowyx-curtain-reveal-rim,color-mix(in oklab,var(--glow-1,oklch(0.58 0.22 265)) calc(25% + 45%*var(--glow-dark,0)),transparent))";

/** How the front ends on the side of the back: the lower one, or the upper one for a back at the top. */
const edgeOf = (at: "bottom" | "top", down: 1 | -1) => {
  const here = `${front}[data-at=${at}]`;
  return [
    `${here}:not([data-edge=straight]){box-shadow:0 ${1.5 * down}rem 3rem -1.5rem rgb(0 0 0/.3)}`,
    `${here}:not([data-edge=straight])::after{box-shadow:inset 0 ${-down}px 0 ${rim}}`,
    `${here}[data-edge=rounded]{margin-${at}:calc(-1*${radius});border-${at}-left-radius:${radius};border-${at}-right-radius:${radius}}`,
    // The back lies as far below the front, or the round corners would show the page.
    `${back}[data-at=${at}][data-edge=rounded]{border-${at === "top" ? "bottom" : "top"}:${radius} solid transparent}`,
  ].join("");
};

const styles = [
  // What drifts must not make the page longer.
  "[data-glowyx-curtain-reveal][data-depth]{overflow:clip}",
  `${back}{scroll-margin-top:${bar}}`,
  "@media screen{",
  edgeOf("bottom", 1),
  edgeOf("top", -1),
  `${front}[data-edge=rounded]{overflow:clip}`,
  // Held at both edges, one that is higher than the window shows its first line, and goes on from there.
  `${back}[data-at=bottom]:not([data-held=no]){position:sticky;top:${bar};bottom:var(--glowyx-curtain-reveal-below,0px)}`,
  `${back}[data-at=top][data-held=yes]{position:sticky;top:min(${bar},var(--glowyx-curtain-reveal-room))}`,
  // Until the script is there. The browser takes one that is held for one in view, and a link to it goes nowhere.
  `${back}:not([data-held]):target,${back}:not([data-held]):has(:target){position:relative;top:auto;bottom:auto}`,
  `${shade}{inset:calc(-1*${radius}) 0;background:oklch(.06 .03 265)}}`,
  // A colour of the system paints all of them, so a line has to part the two.
  `@media (forced-colors:active){${back}{border-color:Canvas}${front}[data-at=bottom]::after{border-bottom:1px solid}${front}[data-at=top]::after{border-top:1px solid}}`,
].join("");

/** How far the content drifts in all, and how much light it lacks while it is covered. */
const DRIFT = "min(12%,5rem)";
const SHADE = 0.4;

interface Curtain {
  at: "bottom" | "top";
  edge: "rounded" | "shadow" | "straight";
  depth: boolean;
  back: Ref<HTMLElement>;
  shade: Ref<HTMLSpanElement>;
}
const CurtainContext = createContext<Curtain | null>(null);

export interface CurtainRevealOwnProps {
  /**
   * Where the back is: at the `bottom`, uncovered when the front has gone by, as a footer, or at the
   * `top`, where the front slides over it, as over a title. Write the two in that order. Default `"bottom"`.
   */
  at?: "bottom" | "top" | undefined;
  /** How the front ends: with round corners and a shadow, with the shadow alone, or plain. Default `"rounded"`. */
  edge?: "rounded" | "shadow" | "straight" | undefined;
  /** Lets the back drift a little and grow lighter while it is uncovered. Default `false`. */
  depth?: boolean | undefined;
}

export type CurtainRevealProps = Omit<
  UseRenderComponentProps<"div">,
  "ref" | keyof CurtainRevealOwnProps
> &
  CurtainRevealOwnProps;

/**
 * The page slides up off what was waiting below it, such as a large footer, or over what stays, such as
 * a title. It holds a `CurtainRevealFront` and a `CurtainRevealBack`. The page scrolls by itself, at its
 * own speed, and the back has any height.
 */
export const CurtainReveal = forwardRef<HTMLElement, CurtainRevealProps>(function CurtainReveal(
  { at = "bottom", edge = "rounded", depth = false, render, className, children, ...props },
  forwardedRef,
) {
  const root = useRef<HTMLElement>(null);
  const backRef = useRef<HTMLElement>(null);
  const shadeRef = useRef<HTMLSpanElement>(null);
  /** Between which shares of the whole's way through the view the back is uncovered. */
  const [way, setWay] = useState<{ from: number; to: number; all: number; spare: number } | null>(
    null,
  );
  const progress = useRef(0);
  /** How far the back is held from its own place, in px. */
  const away = useRef(0);
  /** How high the back is, and how much of that came while people saw it, in px. */
  const size = useRef({ height: 0, grown: 0 });

  const measure = useStableCallback(() => {
    const [element, under] = [root.current, backRef.current];
    const place = element && placeInView(element, findScroller(element, "y"), "y");
    if (!place || !under) return;
    const view = place.view.size;
    const height = under.offsetHeight;
    const room = view - height;
    under.style.setProperty("--glowyx-curtain-reveal-room", `${room}px`);
    // What opens in a back that can be seen goes below the edge. Else all above it would move up, and
    // what was pressed would be behind the front.
    const last = size.current;
    const shown = place.box.start + place.box.size - height < place.view.start + view;
    const grown =
      at === "bottom" && shown && last.height > 0
        ? Math.max(0, last.grown + height - last.height)
        : 0;
    size.current = { height, grown };
    under.style.setProperty("--glowyx-curtain-reveal-below", `${-grown}px`);
    // The room for bars is written there, and what `hold` has added.
    const top = (Number.parseFloat(getComputedStyle(under).scrollMarginTop) || 0) - away.current;
    const all = view + place.box.size;
    const from = at === "bottom" ? place.box.size - height : view - Math.min(top, room);
    const to = at === "bottom" ? from + view - Math.max(top, room + grown) : view + height;
    const next = { from: from / all, to: to / all, all, spare: view / 4 / all };
    progress.current = rangeProgress(place.box, place.view, "enter", "leave");
    setWay((now) =>
      now && now.from === next.from && now.to === next.to && now.all === all ? now : next,
    );
  });

  /**
   * Behind a front that fills the view the back goes to its own place. So nothing in it runs unseen, and
   * a link leads to where it is. A little earlier than needed, for a script that comes late.
   */
  const hold = useStableCallback((now: number) => {
    progress.current = now;
    const under = backRef.current;
    if (!way || !under) return;
    // Nobody sees it any more, so it can wait at the edge again.
    if (size.current.grown > 0 && now <= way.from) return measure();
    const held = at === "bottom" ? now > way.from - way.spare : now < way.to + way.spare;
    const off = at === "bottom" ? Math.min(0, now - way.to) : Math.max(0, now - way.from);
    away.current = held ? Math.round(off * way.all) : 0;
    under.dataset.held = held ? "yes" : "no";
    // Browsers scroll to where it is held, which is the wrong place. This moves the aim to its own.
    under.style.scrollMarginBlock = `calc(${bar} + ${away.current}px) ${-away.current}px`;
  });
  useIsomorphicLayoutEffect(measure, [measure, at, edge]);
  useIsomorphicLayoutEffect(() => hold(progress.current), [hold, way]);

  const watch = useCallback(
    (element: HTMLElement) => {
      const view = element.ownerDocument.defaultView;
      view?.addEventListener("resize", measure);
      const sizes = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(measure);
      for (const box of [element, backRef.current, findScroller(element, "y")]) {
        if (box) sizes?.observe(box);
      }
      return () => {
        view?.removeEventListener("resize", measure);
        sizes?.disconnect();
      };
    },
    [measure],
  );
  useAttach(root, watch);
  useScrollProgress(root, hold);

  useFocusInSight(root, (target) => {
    const [element, under] = [root.current, backRef.current];
    if (!element || !under?.contains(target)) return null;
    const scroller = findScroller(element, "y");
    const all = placeInView(element, scroller, "y");
    if (!all) return null;
    // The browser may have scrolled already, and nobody has looked since.
    hold(rangeProgress(all.box, all.view, "enter", "leave"));
    const place = placeInView(under, scroller, "y");
    if (!place) return null;
    const { start, size } = all.view;
    const now = place.box.start;
    /** Where it would be if nothing held it. */
    const own = all.box.start + (at === "bottom" ? all.box.size - place.box.size : 0);
    const seam = own + under.clientTop + (at === "bottom" ? 0 : under.clientHeight);
    const box = target.getBoundingClientRect();
    const inside = box.top - under.getBoundingClientRect().top;
    const free = at === "bottom" ? now + inside >= seam : now + inside + box.height <= seam;
    if (free && box.top >= start && box.bottom <= start + size) return null;
    // Where the back is now, or as near to it as this fits in the view. Safari hasn't scrolled to it yet.
    const goal = Math.max(
      start + 16 - inside,
      Math.min(now, start + size - box.height - inside - 16),
    );
    return place.offset + own - goal;
  });

  const frames = (from: Keyframe, to: Keyframe) => (at === "bottom" ? [from, to] : [to, from]);
  const options = { subject: root, from: way?.from, to: way?.to, disabled: !depth || !way };
  useScrollAnimation(
    backRef,
    frames(
      { transform: `translateY(calc(${at === "bottom" ? 1 : -1}*${DRIFT}))` },
      { transform: "none" },
    ),
    options,
  );
  useScrollAnimation(shadeRef, frames({ opacity: SHADE }, { opacity: 0 }), options);

  const value = useMemo(
    () => ({ at, edge, depth, back: backRef, shade: shadeRef }),
    [at, edge, depth],
  );
  const own: Record<string, unknown> = {
    "data-glowyx-curtain-reveal": "",
    "data-depth": depth ? "" : undefined,
    className: cn("glowyx relative isolate block min-w-0", className),
    children: (
      <CurtainContext.Provider value={value}>
        {children}
        {/* Spread, because @types/react 18 lacks href and precedence on style; React 19 hoists it. */}
        <style {...{ href: "glowyx-curtain-reveal", precedence: "default" }}>{styles}</style>
      </CurtainContext.Provider>
    ),
  };
  return useRender({
    defaultTagName: "div",
    render,
    ref: [forwardedRef, root],
    props: mergeProps<"div">(props, own),
  });
});

export type CurtainRevealFrontProps = Omit<UseRenderComponentProps<"div">, "ref">;

/** What moves: the content of the page. It needs a colour that covers, and has the page's from the start. */
export const CurtainRevealFront = forwardRef<HTMLElement, CurtainRevealFrontProps>(
  function CurtainRevealFront({ render, className, ...props }, forwardedRef) {
    const { at = "bottom", edge = "straight" } = useContext(CurtainContext) ?? {};
    const own: Record<string, unknown> = {
      "data-curtain-reveal-front": "",
      "data-at": at,
      "data-edge": edge,
      className: cn(
        // The last paragraph's space belongs to the front, or the back would show in it.
        "glowyx relative z-1 flow-root min-w-0 bg-background",
        // Above what it holds, which may have a colour of its own.
        "after:pointer-events-none after:absolute after:inset-0 after:z-1 after:rounded-[inherit] after:content-[''] print:after:hidden",
        className,
      ),
    };
    return useRender({
      defaultTagName: "div",
      render,
      ref: forwardedRef,
      props: mergeProps<"div">(props, own),
    });
  },
);

export type CurtainRevealBackProps = Omit<UseRenderComponentProps<"div">, "ref">;

/** What waits below. Give it its colour itself, because it reaches a little further than what it holds. */
export const CurtainRevealBack = forwardRef<HTMLElement, CurtainRevealBackProps>(
  function CurtainRevealBack({ render, className, children, ...props }, forwardedRef) {
    const nothing = useRef<HTMLElement>(null);
    const curtain = useContext(CurtainContext);
    const own: Record<string, unknown> = {
      "data-curtain-reveal-back": "",
      "data-at": curtain?.at,
      "data-edge": curtain?.edge,
      className: cn("glowyx relative z-0 box-border min-w-0 bg-origin-border", className),
      children: (
        <>
          {curtain?.depth && (
            <span
              ref={curtain.shade}
              data-curtain-reveal-shade=""
              aria-hidden="true"
              className="glowyx pointer-events-none absolute z-1 opacity-0 forced-colors:hidden print:hidden"
            />
          )}
          {children}
        </>
      ),
    };
    return useRender({
      defaultTagName: "div",
      render,
      ref: [forwardedRef, curtain?.back ?? nothing],
      props: mergeProps<"div">(props, own),
    });
  },
);
