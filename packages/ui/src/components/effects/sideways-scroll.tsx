"use client";

import { mergeProps } from "@base-ui/react/merge-props";
import type { UseRenderComponentProps } from "@base-ui/react/use-render";
import { cn } from "cn";
import { forwardRef, type ReactNode, useCallback, useEffect, useRef, useState } from "react";
import { useAttach } from "../../hooks/use-attach.js";
import { useFocusInSight } from "../../hooks/use-focus-in-sight.js";
import { useHash } from "../../hooks/use-hash.js";
import { useHydrated } from "../../hooks/use-hydrated.js";
import { useIsomorphicLayoutEffect } from "../../hooks/use-isomorphic-layout-effect.js";
import { useMediaQuery } from "../../hooks/use-media-query.js";
import { useRender } from "../../hooks/use-render.js";
import { useScrollProgress } from "../../hooks/use-scroll-progress.js";
import { useStableCallback } from "../../hooks/use-stable-callback.js";
import { within } from "../../lib/effect-numbers.js";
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
  shareGone,
  viewOf,
  watchSizes,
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
  header?: ReactNode | undefined;
  /** Called with the number of the item, from 0, when people come to another one. */
  onIndexChange?: ((index: number) => void) | undefined;
}

export type SidewaysScrollProps = Omit<
  UseRenderComponentProps<"section">,
  "ref" | keyof SidewaysScrollOwnProps
> &
  SidewaysScrollOwnProps;

/**
 * Hears of links to an item, a router's too. Only while the page moves the row: in one that people
 * swipe the browser finds the item by itself.
 */
function Links({ onHash }: { onHash: (hash: string) => void }) {
  const [hash] = useHash();
  useEffect(() => {
    // The browser goes to its own idea of the place first.
    let frame = requestAnimationFrame(() => onHash(hash));
    // Nobody else tells of a link to where the address is already.
    const onClick = ({ target }: Event) => {
      if ((target as Element).closest?.("a")?.hash !== location.hash) return;
      onHash("");
      frame = requestAnimationFrame(() => onHash(hash));
    };
    document.addEventListener("click", onClick);
    return () => {
      document.removeEventListener("click", onClick);
      cancelAnimationFrame(frame);
    };
  }, [hash, onHash]);
  return null;
}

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
  /** What a server drew stays as it is until nobody sees it change. Until then, how it was at first. */
  const isHydrated = useHydrated();
  const fresh = useRef<{ offset: number; room: number } | boolean>(!isHydrated);
  /** The last link that was followed. `null` when the browser follows the one that is there already. */
  const gone = useRef(isHydrated ? "" : null);

  const shareNow = (offset: number) => shareGone(way, offset, frame.current, over);

  const measure = useStableCallback(() => {
    const boxes = {
      track: track.current,
      stage: stage.current,
      frame: frame.current,
      list: list.current,
    };
    const read = readSizes(boxes as SidewaysBoxes, { able, minWidth, pace, way });
    if (!read) return;
    const { sizes: next, place, offset } = read;
    spots.current = read.spots;
    if (fresh.current === true) fresh.current = { offset, room: next.room };
    const first = fresh.current;
    if (first) {
      const can = shareNow(offset) === 0 && canBegin(place, offset, offset !== first.offset);
      if (first.room !== next.room || (next.way ? can : able)) fresh.current = false;
      else next.way = null;
    }
    if (JSON.stringify(next) !== JSON.stringify(sizes)) setSizes(next);
  });
  // Before the paint. What it depends on is what changes the answer.
  useIsomorphicLayoutEffect(measure, [measure, able, minWidth, pace, gap]);

  const tell = useStableCallback(() => {
    const seen = track.current && viewOf(track.current);
    if (!seen || !list.current) return;
    // Something above it has another height now, which not every page shows in a size of its own.
    if (way && Math.abs(way.start + way.top - seen.from) > 1) return measure();
    if (fresh.current && able) measure();
    const { offset } = seen;
    const share = shareNow(offset);
    moveRow(list.current, way && share * over);
    if (light.current) moveLight(light.current, share, part);
    last.current = { offset, way };
    const [index] = mark.current;
    mark.current = markAt(spots.current, share, length);
    if (mark.current[0] !== index) onIndexChange?.(mark.current[0]);
  });
  useScrollProgress(track, tell);
  // In the row that people swipe. Once a frame, as above, which a scroll event isn't.
  useScrollProgress(list, tell, { axis: "x", disabled: way !== null });

  /** Leaves people at the item where they were. */
  const settle = useStableCallback(() => {
    const seen = track.current && viewOf(track.current);
    if (!seen || !frame.current || !list.current || length === 0) return;
    // A link of that time was followed long ago.
    if (!way) gone.current = null;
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

  const follow = useStableCallback((hash: string) => {
    const known = gone.current;
    gone.current = hash;
    // Without a link there is no id, and Firefox warns of an empty one.
    if (!hash || known === null || known === hash) return;
    const target = document.getElementById(hash);
    const top = target && placeOf(target, true);
    if (target && top !== null) viewOf(target)?.page.scrollTo({ top });
  });

  const watch = useCallback(
    (element: HTMLElement) => watchSizes(element, [stage.current, list.current], measure),
    [measure],
  );
  useAttach(track, watch);

  const isStop = overflows && !way;
  const own: Record<string, unknown> = {
    "data-glowyx-sideways-scroll": "",
    "data-moved": way ? "" : undefined,
    "aria-label": label,
    className: cn("glowyx relative box-border min-w-0 wrap-break-word", className),
    children: (
      <div ref={track} className="glowyx print:h-auto!" style={{ height: way?.height }}>
        <div
          ref={stage}
          data-sideways-scroll-stage=""
          className={cn(
            "glowyx flow-root scroll-mt-[var(--glowyx-sticky-top,var(--glowyx-inset-top,0px))]",
            way && "sticky print:static",
          )}
          style={{ top: way?.top }}
        >
          {header != null && <div className="glowyx mb-6">{header}</div>}
          <div
            ref={frame}
            data-sideways-scroll-frame=""
            {...(isStop && { role: "group", "aria-label": label, tabIndex: 0 })}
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
                // As long as the line, and the light at its start. Safari rounds the length that a
                // percentage is of, and a short light would stop before the end.
                <span ref={light} className="glowyx block h-full">
                  <span
                    data-sideways-scroll-light=""
                    className="glowyx block h-full rounded-full bg-(--glow-1,oklch(0.58_0.22_265)) forced-colors:bg-[Highlight]"
                    style={{ width: `${part * 100}%` }}
                  />
                </span>
              )}
            </div>
          )}
        </div>
        {way && <Links onHash={follow} />}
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
  UseRenderComponentProps<"li">,
  "ref" | keyof SidewaysScrollItemOwnProps
> &
  SidewaysScrollItemOwnProps;

/** One item of the row. */
export const SidewaysScrollItem = forwardRef<HTMLElement, SidewaysScrollItemProps>(
  function SidewaysScrollItem({ fill = false, render, className, ...props }, forwardedRef) {
    const own: Record<string, unknown> = {
      "data-sideways-scroll-item": "",
      className: cn(
        "glowyx box-border max-w-[calc(100cqi-2*var(--glowyx-sideways-scroll-bleed,0.375rem))] shrink-0 snap-start",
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
