"use client";

import { mergeProps } from "@base-ui/react/merge-props";
import type { UseRenderComponentProps } from "@base-ui/react/use-render";
import { cn } from "cn";
import {
  type CSSProperties,
  createContext,
  forwardRef,
  type RefObject,
  useCallback,
  useContext,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { flushSync } from "react-dom";
import { useAttach } from "../../hooks/use-attach.js";
import { useFocusInSight } from "../../hooks/use-focus-in-sight.js";
import { useIsomorphicLayoutEffect } from "../../hooks/use-isomorphic-layout-effect.js";
import { useReducedMotion } from "../../hooks/use-reduced-motion.js";
import { useRender } from "../../hooks/use-render.js";
import { useScrollProgress } from "../../hooks/use-scroll-progress.js";
import { useStableCallback } from "../../hooks/use-stable-callback.js";
import { within } from "../../lib/effect-numbers.js";
import { mediaStore } from "../../lib/media-store.js";
import { findScroller, placeInView } from "../../lib/scroll-range.js";

const view = "var(--glowyx-scroll-scene-view,100svh)";
const top = "var(--glowyx-scroll-scene-top)";
const runway = "[data-glowyx-scroll-scene]:not([data-flat])";
const stuck = "[data-scroll-scene-stage]:not([data-flat])";

// svh, so that nothing jumps when a phone hides its address bar. The least height and not the height:
// a stage with more on it grows, which is how the script finds out, and cuts nothing off without it.
const styles = [
  `@media screen{[data-scroll-scene-stage]{min-height:calc(${view} - ${top})}}`,
  "@media screen and (prefers-reduced-motion: no-preference){",
  `${runway}{min-height:calc(${view} * (1 + var(--glowyx-scroll-scene-length)) - ${top})}`,
  `${stuck}{position:sticky;top:${top}}}`,
  // Nothing would move on the stage, so nobody has to scroll past it.
  `@media (scripting: none){${runway}{min-height:0}${stuck}{position:relative}}`,
].join("");

const alignments = { center: "justify-center", start: "justify-start" };

/** The phase, from 1, that stands at `progress`. A third written as 0.3333 is one all the same. */
const phaseAt = (progress: number, phases: number) =>
  Math.min(phases, Math.floor(progress * phases + 0.001) + 1);

interface Scene {
  stage: RefObject<HTMLElement | null>;
  flat: boolean;
  rest: number;
  phases: number;
  align: keyof typeof alignments;
}
const SceneContext = createContext<Scene | null>(null);

/** Whether something between the scene and what scrolls hides its overflow. Nothing sticks in that. */
function isHeld(scene: Element, scroller: Element | null): boolean {
  const { body, documentElement } = scene.ownerDocument;
  for (let box = scene.parentElement; box && box !== scroller; box = box.parentElement) {
    if (box === documentElement) break;
    // The body's overflow is the page's, unless the html element has one too.
    if (box === body && getComputedStyle(documentElement).overflowY === "visible") break;
    if (/hidden|auto|scroll/.test(getComputedStyle(box).overflowY)) return true;
  }
  return false;
}

/** At once, because the page is laid out for the paper before React would render by itself. */
const onPaperChange = (onChange: () => void) =>
  mediaStore("print").subscribe(() => flushSync(onChange));
const isPaper = () => mediaStore("print").matches();

export interface ScrollSceneOwnProps {
  /** How long the stage is held, in screen heights that people scroll. `0` is a plain section. Default `2`. */
  length?: number | undefined;
  /** Called with a number from 0 to 1: once at the start, then once a frame at most, when it has changed. */
  onProgress?: ((progress: number) => void) | undefined;
  /** Cuts the way into so many equal phases. The stage says which one it is in `data-phase`, from 1. */
  phases?: number | undefined;
  /** Called with the phase, from 1: once at the start, then when another begins. */
  onPhaseChange?: ((phase: number) => void) | undefined;
  /** The progress that is shown when nothing may move, on the server and on paper. Default `1`. */
  rest?: number | undefined;
  /** Where the content stands on the stage. Default `"center"`. */
  align?: "center" | "start" | undefined;
  /** Room for a bar above the stage, in px. Default what sticks to the page's top has asked for, else none. */
  top?: number | undefined;
}

// React has an onProgress of its own, for films that load.
export type ScrollSceneProps = Omit<
  UseRenderComponentProps<"section">,
  "ref" | keyof ScrollSceneOwnProps
> &
  ScrollSceneOwnProps;

/**
 * A stretch of the page that holds its `ScrollSceneStage` on the screen while people scroll through
 * it. How far they are is on the stage as `--scene`, from 0 to 1, for the CSS of what is on it. The
 * page scrolls by itself, at its own speed.
 *
 * With reduced motion, on paper, without a script, and when the content is higher than the screen, it
 * is a plain section that shows `rest`. It then has `data-flat`, if there is a script to say so.
 */
export const ScrollScene = forwardRef<HTMLElement, ScrollSceneProps>(function ScrollScene(
  {
    length = 2,
    onProgress,
    phases = 0,
    onPhaseChange,
    rest = 1,
    align = "center",
    top,
    render,
    className,
    style,
    children,
    ...props
  },
  forwardedRef,
) {
  const ref = useRef<HTMLElement>(null);
  const stage = useRef<HTMLElement>(null);
  const screens = within(length, 0, 100, 2);
  const parts = Math.floor(within(phases, 0, 1000, 0));
  const resting = within(rest, 0, 1, 1);

  const reduced = useReducedMotion();
  const paper = useSyncExternalStore(onPaperChange, isPaper, () => false);
  /** The content doesn't fit, or nothing sticks here. */
  const [unfit, setUnfit] = useState(false);
  const flat = unfit || reduced || paper || screens === 0;

  const scroller = useRef<Element | null>(null);
  const told = useRef<{ progress?: number; phase?: number }>({});

  const show = useStableCallback((progress: number) => {
    const element = stage.current;
    if (!element) return;
    const rounded = Math.round(progress * 1e4) / 1e4;
    element.style.setProperty("--scene", String(rounded));
    if (rounded !== told.current.progress) {
      told.current.progress = rounded;
      onProgress?.(rounded);
    }
    if (parts === 0) return;
    const phase = phaseAt(progress, parts);
    element.dataset.phase = String(phase);
    if (phase !== told.current.phase) {
      told.current.phase = phase;
      onPhaseChange?.(phase);
    }
  });

  /** Where the scene is: the scroll position at which it begins, how far it goes, and the progress. */
  const look = () => {
    const place = ref.current && placeInView(ref.current, scroller.current, "y");
    if (!place || !stage.current) return null;
    const bar = Number.parseFloat(getComputedStyle(stage.current).top) || 0;
    const gone = place.view.start + bar - place.box.start;
    const way = place.box.size - stage.current.offsetHeight;
    return {
      start: place.offset - gone,
      way,
      progress: way > 0 ? Math.min(1, Math.max(0, gone / way)) : resting,
    };
  };
  const update = useStableCallback(() => {
    const now = flat ? { progress: resting } : look();
    if (now) show(now.progress);
  });

  /** The sizes it went flat with. What is on the stage may be lower at rest than on the way. */
  const flattened = useRef<string | null>(null);
  const measure = useStableCallback(() => {
    const [scene, element] = [ref.current, stage.current];
    // Paper has no height to fit in.
    if (!scene || !element || paper) return;
    const last = scroller.current;
    // A flat scene fills its panel exactly, which then has nothing to scroll, but is still its screen.
    const kept = last && /auto|scroll/.test(getComputedStyle(last).overflowY) ? last : null;
    const box = findScroller(scene, "y") ?? kept;
    scroller.current = box;
    // The screen of a panel is the panel.
    if (box) scene.style.setProperty("--glowyx-scroll-scene-view", `${box.clientHeight}px`);
    else if (last) scene.style.removeProperty("--glowyx-scroll-scene-view");
    const room = Number.parseFloat(getComputedStyle(element).minHeight);
    const height = element.offsetHeight;
    const next = isHeld(scene, box) || height > room + 1;
    const sizes = `${height} ${room}`;
    if (unfit && !next && (flattened.current ?? sizes) === sizes) {
      flattened.current = sizes;
      return;
    }
    flattened.current = next && unfit ? sizes : null;
    setUnfit(next);
  });

  // Before the paint: what is written here isn't what the server sent, or what React writes.
  // What it depends on is what changes the sizes.
  useIsomorphicLayoutEffect(() => {
    if (flat) update();
    measure();
    if (!flat) update();
  }, [flat, resting, parts, screens, top, measure, update]);

  const watch = useCallback(
    (element: HTMLElement) => {
      if (typeof ResizeObserver === "undefined") return undefined;
      const sizes = new ResizeObserver(() => {
        measure();
        update();
      });
      sizes.observe(element);
      if (scroller.current) sizes.observe(scroller.current);
      return () => sizes.disconnect();
    },
    [measure, update],
  );
  useAttach(stage, watch);
  useScrollProgress(ref, update, { disabled: flat });

  useFocusInSight(ref, (target) => {
    const at = Number.parseFloat(
      target.closest("[data-phase-at]")?.getAttribute("data-phase-at") ?? "",
    );
    const now = flat ? null : look();
    if (!now || Number.isNaN(at)) return null;
    const place = within(at, 0, 1, 0);
    const seen =
      parts > 0
        ? phaseAt(now.progress, parts) === phaseAt(place, parts)
        : now.progress >= place - 0.001;
    // Rounded up, or the phase before would still stand.
    return seen ? null : Math.ceil(now.start + place * now.way);
  });

  const own: Record<string, unknown> = {
    "data-glowyx-scroll-scene": "",
    "data-flat": flat ? "" : undefined,
    className: cn("glowyx relative block", className),
    style: {
      "--glowyx-scroll-scene-length": screens,
      "--glowyx-scroll-scene-top":
        top === undefined
          ? "var(--glowyx-sticky-top, var(--glowyx-inset-top, 0px))"
          : `${within(top, 0, 10_000, 0)}px`,
      ...style,
    } as CSSProperties,
    children: (
      <SceneContext.Provider value={{ stage, flat, rest: resting, phases: parts, align }}>
        {children}
        {/* Spread, because @types/react 18 lacks href and precedence on style; React 19 hoists it. */}
        <style {...{ href: "glowyx-scroll-scene", precedence: "default" }}>{styles}</style>
      </SceneContext.Provider>
    ),
  };

  return useRender({
    defaultTagName: "section",
    render,
    ref: [forwardedRef, ref],
    props: mergeProps<"section">(props, own),
  });
});

export type ScrollSceneStageProps = Omit<UseRenderComponentProps<"div">, "ref">;

/** What stays on the screen, one screen high. `--scene` and `data-phase` are on it. */
export const ScrollSceneStage = forwardRef<HTMLElement, ScrollSceneStageProps>(
  function ScrollSceneStage({ render, className, style, ...props }, forwardedRef) {
    const nothing = useRef<HTMLElement>(null);
    const scene = useContext(SceneContext);
    const { stage, flat, rest, phases, align } = scene ?? {
      stage: nothing,
      flat: true,
      rest: 1,
      phases: 0,
      align: "center",
    };
    const own: Record<string, unknown> = {
      "data-scroll-scene-stage": "",
      "data-flat": flat ? "" : undefined,
      // The script writes on from here.
      "data-phase": phases > 0 ? phaseAt(rest, phases) : undefined,
      // Clipped at the sides only: what flies out of the picture must not widen the page.
      className: cn(
        "glowyx relative box-border flex w-full flex-col overflow-x-clip",
        alignments[align],
        className,
      ),
      style: { "--scene": rest, ...style } as CSSProperties,
    };
    return useRender({
      defaultTagName: "div",
      render,
      ref: [forwardedRef, stage as RefObject<HTMLElement>],
      props: mergeProps<"div">(props, own),
    });
  },
);
