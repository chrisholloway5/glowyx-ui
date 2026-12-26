"use client";

import { mergeProps } from "@base-ui/react/merge-props";
import { useRender } from "@base-ui/react/use-render";
import { cn } from "cn";
import { forwardRef, type ReactNode, useCallback, useEffect, useRef, useState } from "react";
import { useAttach } from "../../hooks/use-attach.js";
import { useFocusInSight } from "../../hooks/use-focus-in-sight.js";
import { useHash } from "../../hooks/use-hash.js";
import { useHydrated } from "../../hooks/use-hydrated.js";
import { useIsomorphicLayoutEffect } from "../../hooks/use-isomorphic-layout-effect.js";
import { useMediaQuery } from "../../hooks/use-media-query.js";
import { useScrollProgress } from "../../hooks/use-scroll-progress.js";
import { useStableCallback } from "../../hooks/use-stable-callback.js";
import { within } from "../../lib/effect-numbers.js";
import { findScroller } from "../../lib/scroll-range.js";
import {
  canBegin,
  homeOf,
  isRtl,
  type Mark,
  markAt,
  moveLight,
  moveRow,
  playRow,
  reachOf,
  readSizes,
  type SidewaysBoxes,
  type SidewaysFrame,
  type SidewaysSizes,
  type Spot,
  shareAt,
  viewOf,
} from "../../lib/sideways-scroll-way.js";

export interface SidewaysScrollOwnProps {
  /** What is in the row, such as "Projects". It names the region. */
  label: string;
  /** From which width of its own, in px, the page moves the row. Under it people swipe. Default `768`. */
  minWidth?: number | undefined;
  /** How many pixels the row goes for each one that the page scrolls. Default `1`. */
  pace?: number | undefined;
  /** The room between two items, in px. Default `24`. */
  gap?: number | undefined;
  /** Shows a thin line with a light that marks the place. Default `true`. */
  progress?: boolean | undefined;
  /** What stands still above the row, such as a heading. */
  header?: ReactNode;
  /** Called with the number of the item, from 0, when people come to another one. */
  onIndexChange?: ((index: number) => void) | undefined;
}

export type SidewaysScrollProps = Omit<
  useRender.ComponentProps<"section">,
  "ref" | keyof SidewaysScrollOwnProps
> &
  SidewaysScrollOwnProps;

/**
 * A row that goes sideways while the page scrolls down. On a touchscreen, in a small window, and with
 * reduced motion it is a row that people swipe, and so it comes from the server.
 */
export const SidewaysScroll = forwardRef<HTMLElement, SidewaysScrollProps>(function SidewaysScroll(
  {
    label,
    minWidth = 768,
    pace = 1,
    gap = 24,
    progress = true,
    header,
    onIndexChange,
    render,
    className,
    children,
    ...props
  },
  forwardedRef,
) {
  /** As high as the way is long. The stage in it is what stays on the screen. */
  const track = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const frame = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const light = useRef<HTMLSpanElement>(null);

  const able = useMediaQuery(
    "screen and (pointer: fine) and (prefers-reduced-motion: no-preference)",
  );
  const [sizes, setSizes] = useState<SidewaysSizes>({ length: 0, room: 0, way: null });
  const { length, room, way } = sizes;
  const over = length - room;
  const overflows = over > 1;
  /** How long the light is, as a share of its line. */
  const part = Math.max(0.06, room / length);

  const spots = useRef<Spot[]>([]);
  /** Where people are in the row, which outlasts a new size of the window. */
  const mark = useRef<Mark>([0, 0]);
  /** What the last frame was drawn by. */
  const last = useRef<SidewaysFrame>({ offset: 0, way: null });
  /** What a server drew stays as it is until nobody sees it change. */
  const fresh = useRef(!useHydrated());
  const first = useRef<{ offset: number; room: number } | null>(null);

  /** How much of its way the row has gone, from 0 to 1. */
  const shareNow = (offset: number) => {
    if (way) return within((offset - way.start) / way.length, 0, 1, 0);
    return overflows ? Math.min(1, Math.abs(frame.current?.scrollLeft ?? 0) / over) : 0;
  };

  const measure = useStableCallback(() => {
    const boxes = {
      track: track.current,
      stage: stage.current,
      frame: frame.current,
      list: list.current,
    };
    const read = readSizes(boxes as SidewaysBoxes, {
      able,
      // The way may bring a scrollbar, which must not take the width for it away again.
      minWidth: minWidth - (way ? 24 : 0),
      pace: within(pace, 0.1, 10, 1),
    });
    if (!read) return;
    const { sizes: next, place, offset } = read;
    spots.current = read.spots;
    first.current ??= { offset, room: next.room };
    if (first.current.room !== next.room) fresh.current = false;
    if (fresh.current && next.way) {
      const scrolled = offset !== first.current.offset;
      if (shareNow(offset) === 0 && canBegin(place, offset, scrolled)) fresh.current = false;
      else next.way = null;
    }
    if (JSON.stringify(next) !== JSON.stringify(sizes)) setSizes(next);
  });
  // Before the paint. What it depends on is what changes the answer.
  useIsomorphicLayoutEffect(measure, [measure, able, minWidth, pace, gap]);

  const tell = useStableCallback(() => {
    const seen = track.current && viewOf(track.current);
    if (!seen || !list.current) return;
    if (fresh.current) measure();
    const share = shareNow(seen.offset);
    moveRow(list.current, way && share * over);
    if (light.current) moveLight(light.current, share, part);
    last.current = { offset: seen.offset, way };
    const [index] = mark.current;
    mark.current = markAt(spots.current, share, length);
    if (mark.current[0] !== index) onIndexChange?.(mark.current[0]);
  });
  useScrollProgress(track, tell);

  /** Leaves people at the item where they were. */
  const settle = useStableCallback(() => {
    const seen = track.current && viewOf(track.current);
    if (!seen || !frame.current || !list.current || length === 0) return;
    const share = shareAt(spots.current, mark.current, length);
    // A row that was swiped before has kept its place by itself.
    if (!way && last.current.way) {
      frame.current.scrollLeft = (isRtl(list.current) ? -1 : 1) * share * over;
    }
    const top = homeOf(seen, last.current, way, share);
    if (top !== null) seen.page.scrollTo({ top, behavior: "instant" });
    tell();
  });
  useIsomorphicLayoutEffect(() => {
    settle();
    return sizes.way && list.current
      ? playRow(list.current, sizes.way, sizes.length - sizes.room)
      : undefined;
  }, [sizes, settle]);

  /** The scroll position at which something in the row can be seen, or stands at the start. */
  const placeOf = (target: Element, atStart: boolean) => {
    const seen = track.current && viewOf(track.current);
    if (!way || !seen || !list.current?.contains(target)) return null;
    const now = shareNow(seen.offset) * over;
    const to = within(reachOf(list.current, target, room, atStart ? null : now), 0, over, 0);
    return !atStart && to === now ? null : way.start + (to / over) * way.length;
  };
  useFocusInSight(track, (target) => placeOf(target, false));

  const [hash] = useHash();
  const gone = useRef("");
  const follow = useStableCallback((again: boolean) => {
    // The browser finds an item by itself in a row that people swipe.
    if (fresh.current) gone.current = hash;
    if (!way || !hash || (gone.current === hash && !again)) return;
    gone.current = hash;
    const target = document.getElementById(hash);
    const top = target && placeOf(target, true);
    if (typeof top === "number") viewOf(target as Element)?.page.scrollTo({ top });
  });
  // biome-ignore lint/correctness/useExhaustiveDependencies: these say when to look again
  useEffect(() => {
    // The browser goes to its own idea of the place first.
    const frame = requestAnimationFrame(() => follow(false));
    return () => cancelAnimationFrame(frame);
  }, [follow, hash, way]);

  const watch = useCallback(
    (element: HTMLElement) => {
      const { body } = element.ownerDocument;
      // Nobody else tells of a link to the place where the address is already.
      const onClick = ({ target }: Event) => {
        const link = (target as Element).closest?.("a");
        if (link?.hash && link.hash === location.hash) requestAnimationFrame(() => follow(true));
      };
      body.addEventListener("click", onClick);
      const sizes = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(measure);
      for (const box of [element, stage.current, list.current, findScroller(element, "y"), body]) {
        if (box) sizes?.observe(box);
      }
      return () => {
        body.removeEventListener("click", onClick);
        sizes?.disconnect();
      };
    },
    [measure, follow],
  );
  useAttach(track, watch);

  const isStop = overflows && !way;
  const own: Record<string, unknown> = {
    "data-glowyx-sideways-scroll": "",
    "data-moved": way ? "" : undefined,
    "aria-label": label,
    className: cn("glowyx relative box-border block min-w-0", className),
    children: (
      <div ref={track} className="glowyx min-w-0 print:h-auto!" style={{ height: way?.height }}>
        <div
          ref={stage}
          data-sideways-scroll-stage=""
          className={cn(
            "glowyx min-w-0 scroll-mt-[var(--glowyx-sticky-top,var(--glowyx-inset-top,0px))]",
            way && "sticky print:static",
          )}
          style={{ top: way?.top }}
        >
          {header != null && <div className="glowyx mb-6">{header}</div>}
          <div
            ref={frame}
            data-sideways-scroll-frame=""
            {...(isStop && { role: "group", "aria-label": label, tabIndex: 0 })}
            onScroll={tell}
            // Both paddings are taken back by a margin: they are there for focus rings and shadows.
            className={cn(
              "glowyx @container box-border mx-[calc(-1*var(--glowyx-sideways-scroll-bleed,0.375rem))] -my-2 py-2 print:overflow-visible",
              way
                ? "overflow-x-clip"
                : "overflow-x-auto pointer-coarse:snap-x pointer-coarse:snap-proximity overflow-y-hidden overscroll-x-contain scroll-px-[var(--glowyx-sideways-scroll-bleed,0.375rem)] outline-ring [scrollbar-width:none] focus-visible:outline-(length:--glowyx-ring-width,3px) focus-visible:-outline-offset-[3px] [&::-webkit-scrollbar]:hidden",
            )}
          >
            <ul
              ref={list}
              // Safari takes a list without marks for no list.
              // biome-ignore lint/a11y/noRedundantRoles: see above
              role="list"
              className="glowyx relative m-0 box-border flex w-max min-w-full list-none px-[var(--glowyx-sideways-scroll-bleed,0.375rem)] py-0 print:w-auto print:transform-none! print:flex-wrap"
              style={{ gap: within(gap, 0, 1000, 24) }}
            >
              {children}
            </ul>
          </div>
          {progress && (
            <div
              aria-hidden="true"
              className={cn(
                "glowyx mt-6 h-0.5 overflow-clip rounded-full bg-border print:hidden",
                length > 0 && !overflows && "invisible",
              )}
            >
              {overflows && (
                <span
                  ref={light}
                  data-sideways-scroll-light=""
                  className="glowyx block h-full rounded-full bg-(--glow-1,oklch(0.58_0.22_265)) forced-colors:bg-[Highlight]"
                  style={{ width: `${part * 100}%` }}
                />
              )}
            </div>
          )}
        </div>
      </div>
    ),
  };
  return useRender({
    defaultTagName: "section",
    render,
    ref: forwardedRef,
    props: mergeProps<"section">(props, own),
  });
});

export interface SidewaysScrollItemOwnProps {
  /** Makes it as wide as the row. Default `false`: give it a width of its own. */
  fill?: boolean | undefined;
}
export type SidewaysScrollItemProps = Omit<
  useRender.ComponentProps<"li">,
  "ref" | keyof SidewaysScrollItemOwnProps
> &
  SidewaysScrollItemOwnProps;

/** One item of the row. */
export const SidewaysScrollItem = forwardRef<HTMLElement, SidewaysScrollItemProps>(
  function SidewaysScrollItem({ fill = false, render, className, ...props }, forwardedRef) {
    const own: Record<string, unknown> = {
      "data-sideways-scroll-item": "",
      className: cn(
        "glowyx box-border max-w-[calc(100cqi-2*var(--glowyx-sideways-scroll-bleed,0.375rem))] shrink-0 snap-start wrap-break-word",
        fill && "w-[calc(100cqi-2*var(--glowyx-sideways-scroll-bleed,0.375rem))]",
        className,
      ),
    };
    return useRender({
      defaultTagName: "li",
      render,
      ref: forwardedRef,
      props: mergeProps<"li">(props, own),
    });
  },
);
