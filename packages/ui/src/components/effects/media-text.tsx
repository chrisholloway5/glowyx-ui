"use client";

import { mergeProps } from "@base-ui/react/merge-props";
import type { UseRenderComponentProps } from "@base-ui/react/use-render";
import { cn } from "cn";
import {
  type CSSProperties,
  forwardRef,
  type ReactNode,
  type RefObject,
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
} from "react";
import { useAttach } from "../../hooks/use-attach.js";
import { useIsomorphicLayoutEffect } from "../../hooks/use-isomorphic-layout-effect.js";
import { MotionScopeContext, useMotionScope } from "../../hooks/use-motion-scope.js";
import { useReducedMotion } from "../../hooks/use-reduced-motion.js";
import { useRender } from "../../hooks/use-render.js";
import { pausedValue, useRunning, useStopped } from "../../hooks/use-running.js";
import { useScrollAnimation } from "../../hooks/use-scroll-animation.js";
import { safeSeconds, seconds, within } from "../../lib/effect-numbers.js";

/**
 * The room at the sides, for letters that lean out of their box. More of it would make a page wider
 * than a phone when the letters are large, and a panel would cover the full stop after it.
 */
const ROOM = "0.08em";

// There and back, from the middle of the way, which is where the still picture stands.
const clock =
  "calc(var(--glowyx-media-text-duration)/2) calc(var(--glowyx-media-text-duration)/-4) ease-in-out infinite alternate";

const styles = [
  "@keyframes glowyx-media-text-image{from{background-position:var(--glowyx-media-text-from)}to{background-position:var(--glowyx-media-text-to)}}",
  "@keyframes glowyx-media-text-layer{from{transform:translate(-4%,-12%)}to{transform:translate(4%,12%)}}",
  `@media (prefers-reduced-motion: no-preference){[data-media-text-drift=image]{animation:glowyx-media-text-image ${clock}}`,
  `[data-media-text-drift=layer]{animation:glowyx-media-text-layer ${clock}}}`,
  "[data-glowyx-media-text][data-paused],[data-glowyx-media-text][data-paused] [data-media-text-drift]{animation-play-state:paused}",
  // Browsers leave backgrounds out of a printed page, and here the background is the words. What is
  // written on the element itself gives way to nothing less than !important.
  "@media print,(forced-colors: active){[data-glowyx-media-text]{background-image:none!important;-webkit-text-fill-color:currentColor}",
  "[data-media-text-words]{filter:none!important}[data-media-text-media]{display:none}}",
].join("");

/** Where the words of a CSS position stand, in percent. */
const places: Record<string, number> = { left: 0, top: 0, center: 50, right: 100, bottom: 100 };

/**
 * A place beside `position`: so many steps across and down, but never past the picture's edge. The bit
 * of a letter's size is for a picture as large as the words, where a percentage moves nothing. The
 * room round the letters hides it.
 */
function placeBeside(position: string, across: number, down: number): string {
  const [first, second] = (position.trim() || "center").split(/\s+/);
  const turned = /top|bottom/.test(first ?? "") || /left|right/.test(second ?? "");
  const beside = (word = "center", step: number) => {
    const share = places[word] ?? (word.endsWith("%") ? Number.parseFloat(word) : Number.NaN);
    const place = Number.isNaN(share) ? word : `${within(share + 18 * step, 0, 100, 50)}%`;
    return `calc(${place} + ${0.12 * step}em)`;
  };
  return `${beside(turned ? second : first, across)} ${beside(turned ? first : second, down)}`;
}

/**
 * Lets the films in `ref` play only while `moves`. Those go on that played, or that were to start by
 * themselves. One that its owner has stopped, or that is over, stays so.
 */
function useFilms(ref: RefObject<HTMLElement | null>, moves: boolean, reduced: boolean): void {
  const now = useRef({ moves: false, reduced: false });
  const wanted = useRef(new WeakMap<HTMLVideoElement, boolean>());

  const settle = useCallback((film: HTMLVideoElement) => {
    // Nobody could turn its sound off, and a phone would play it over the whole screen.
    film.muted = true;
    film.playsInline = true;
    const plays = wanted.current.get(film) ?? (film.autoplay || !film.paused);
    wanted.current.set(film, plays);
    if (now.current.moves) {
      // Refused, as with a phone that saves power, it keeps showing its poster.
      if (plays && film.paused) film.play()?.catch(() => {});
      return;
    }
    // Chromium itself stops and starts a film that begins by itself, until a script has done so once.
    if (!film.paused) film.pause();
    if (now.current.reduced && (film.autoplay || film.currentTime > 0)) {
      film.autoplay = false;
      // Back to its poster.
      film.load();
    }
  }, []);

  const attach = useCallback(
    (box: HTMLElement) => {
      const hear = ({ type, target }: Event) => {
        const film = target as HTMLVideoElement;
        if (film.localName !== "video") return;
        if (type === "play") {
          wanted.current.set(film, true);
          settle(film);
        }
        // Not when we did it. And the event comes late: the film may be playing again.
        else if (now.current.moves && film.paused) wanted.current.set(film, false);
      };
      box.addEventListener("play", hear, true);
      box.addEventListener("pause", hear, true);
      return () => {
        box.removeEventListener("play", hear, true);
        box.removeEventListener("pause", hear, true);
      };
    },
    [settle],
  );
  useAttach(ref, attach);

  // After every render: another film may have come with it.
  useEffect(() => {
    now.current = { moves, reduced };
    for (const film of ref.current?.querySelectorAll("video") ?? []) settle(film);
  });
}

export interface MediaTextOwnProps {
  /** The address of a picture that the letters show. */
  image?: string | undefined;
  /**
   * Any element instead of `image`: a `<video>`, or moving light such as an Aurora. It fills the box
   * of the words, which have to stand on a plain colour then.
   */
  media?: ReactNode | undefined;
  /**
   * Which part of a picture or a video is seen, as CSS writes a background's position: `"top"`,
   * `"30% 60%"`. Default `"center"`.
   */
  position?: string | undefined;
  /** Whether it stands, moves slowly to and fro, or shifts as the page scrolls. Default `"still"`. */
  motion?: "still" | "drift" | "scroll" | undefined;
  /** With `media`: the surface that the words stand on. Default `"page"`. */
  panel?: "page" | "card" | undefined;
  /** Seconds for a drift there and back. A bigger number is slower. Default `24`. */
  duration?: number | undefined;
  /** Holds the drift, the videos, and every effect in `media` where they are. They go on from there. Default `false`. */
  paused?: boolean | undefined;
  /** The colour of the letters while a picture loads, and when it never comes. Default the text's own. */
  fallback?: string | undefined;
}

export type MediaTextProps = Omit<UseRenderComponentProps<"span">, "ref"> & MediaTextOwnProps;

/**
 * Large letters that show a picture, a video or moving light. The words stay ordinary text, and all
 * their lines share one picture. With neither `image` nor `media` it is plain text.
 */
export const MediaText = forwardRef<HTMLElement, MediaTextProps>(function MediaText(
  {
    image,
    media,
    position = "center",
    motion = "still",
    panel = "page",
    duration = 24,
    paused = false,
    fallback = "currentColor",
    render,
    className,
    style,
    children,
    ...props
  },
  forwardedRef,
) {
  const ref = useRef<HTMLElement>(null);
  const box = useRef<HTMLSpanElement>(null);
  const layer = useRef<HTMLSpanElement>(null);
  const id = `glowyx-media-text-${useId().replace(/[^\w-]/g, "")}`;
  const scope = useMotionScope();
  const stopped = useStopped(paused);
  const running = useRunning(ref, stopped);
  const reduced = useReducedMotion();

  const layered = Boolean(media);
  const pictured = !layered && Boolean(image);
  const shown = layered || pictured;
  const drifts = motion === "drift" && safeSeconds(duration) > 0;

  useFilms(box, running && !reduced, reduced);
  // While the words go up the picture behind them lags, as what is further away does.
  useScrollAnimation(
    layered ? layer : ref,
    layered
      ? [{ transform: "translateY(-20%)" }, { transform: "translateY(20%)" }]
      : [
          { backgroundPosition: placeBeside(position, 0, 1) },
          { backgroundPosition: placeBeside(position, 0, -1) },
        ],
    { subject: ref, disabled: motion !== "scroll" || stopped || !shown },
  );
  // Slanted letters lean out further, and no style sheet can tell them. The words stay where they are.
  useIsomorphicLayoutEffect(() => {
    const root = ref.current;
    if (!root) return;
    const leans = getComputedStyle(root).fontStyle !== "normal";
    root.style.setProperty("--glowyx-media-text-room", leans ? "0.22em" : ROOM);
  });
  // An effect in `media` stops with this one.
  const inside = useMemo(
    () => ({ paused: stopped, setPaused: scope?.setPaused ?? (() => {}) }),
    [stopped, scope],
  );

  const own: Record<string, unknown> = {
    "data-glowyx-media-text": "",
    "data-paused": pausedValue(stopped, running),
    "data-media-text-drift": pictured && drifts ? "image" : undefined,
    className: cn(
      "glowyx",
      // As wide as the words, so that the picture isn't laid behind the empty rest of a line. The hair on
      // top is for a parent of the same width, where a rounded pixel would make two lines of them. A
      // word too long for the line breaks, because nothing of it would be seen outside the box.
      shown &&
        "-mx-(--glowyx-media-text-room) box-border inline-block max-w-[calc(100%+2*var(--glowyx-media-text-room)+0.01em)] wrap-break-word",
      // Room for tails too: a background is only painted inside the box. What it lies over can be
      // pressed through it.
      pictured &&
        "pointer-events-none -mt-[0.15em] -mb-[0.22em] bg-cover bg-clip-text px-(--glowyx-media-text-room) pt-[0.15em] pb-[0.22em] [-webkit-text-fill-color:transparent] selection:[-webkit-text-fill-color:currentColor]",
      className,
    ),
    style: {
      "--glowyx-media-text-duration": seconds(duration),
      "--glowyx-media-text-room": ROOM,
      ...(layered && panel === "card" && { "--glowyx-media-text-panel": "var(--card)" }),
      ...(pictured && {
        // Below the picture, in the shape of the letters: what shows until it is there.
        backgroundColor: fallback,
        backgroundImage: `linear-gradient(var(--glowyx-media-text-shade,transparent) 0 0),url(${JSON.stringify(image)})`,
        backgroundPosition: position,
        "--glowyx-media-text-from": placeBeside(position, -1, -1),
        "--glowyx-media-text-to": placeBeside(position, 1, 1),
      }),
      ...style,
    } as CSSProperties,
    children: (
      <>
        {layered ? (
          <span className="glowyx relative isolate block">
            {/* A pixel smaller than the panel, so that no edge of it shows. */}
            <span
              ref={box as RefObject<HTMLSpanElement>}
              aria-hidden="true"
              data-media-text-media=""
              // By hand, because React 18 doesn't know it, and leaves out what isn't a string.
              {...({ inert: "inert" } as object)}
              className="glowyx pointer-events-none absolute inset-px -z-10 overflow-hidden"
              style={{ backgroundColor: fallback }}
            >
              <span
                ref={layer as RefObject<HTMLSpanElement>}
                data-media-text-layer=""
                data-media-text-drift={drifts ? "layer" : undefined}
                className={cn(
                  "glowyx absolute [&>*]:size-full [&>*]:object-cover [&>*]:[object-position:inherit]",
                  motion === "still" ? "inset-0" : "-inset-x-[6%] -inset-y-1/2",
                )}
                style={{ objectPosition: position }}
              >
                <MotionScopeContext.Provider value={inside}>{media}</MotionScopeContext.Provider>
              </span>
              <span className="glowyx absolute inset-0 bg-(--glowyx-media-text-shade)" />
            </span>
            {/* A panel in the colour of the page, with a hole where a letter is. */}
            <svg aria-hidden="true" width="0" height="0" className="glowyx absolute">
              <filter
                id={id}
                x="0"
                y="0"
                width="100%"
                height="100%"
                colorInterpolationFilters="sRGB"
              >
                <feFlood
                  style={{ floodColor: "var(--glowyx-media-text-panel,var(--background))" }}
                />
                <feComposite in2="SourceGraphic" operator="out" />
              </filter>
            </svg>
            <span
              data-media-text-words=""
              // What is selected makes a hole as well. Half a hole leaves the letters to be seen.
              className="glowyx box-border block px-(--glowyx-media-text-room) pt-[0.15em] pb-[0.22em] selection:bg-foreground/30"
              style={{ filter: `url(#${id})` }}
            >
              {children}
            </span>
          </span>
        ) : pictured ? (
          <span data-media-text-words="" className="glowyx pointer-events-auto">
            {children}
          </span>
        ) : (
          children
        )}
        {/* Spread, because @types/react 18 lacks href and precedence on style; React 19 hoists it. */}
        <style {...{ href: "glowyx-media-text", precedence: "default" }}>{styles}</style>
      </>
    ),
  };

  return useRender({
    defaultTagName: "span",
    render,
    ref: [forwardedRef, ref],
    props: mergeProps<"span">(props, own),
  });
});
