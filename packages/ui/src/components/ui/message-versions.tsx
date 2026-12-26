"use client";

import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react";
import { forwardRef, useRef } from "react";
import { useAnnounce } from "../../hooks/use-announce.js";
import { useControllableState } from "../../hooks/use-controllable-state.js";
import { useIsomorphicLayoutEffect } from "../../hooks/use-isomorphic-layout-effect.js";
import { useMergedRefs } from "../../hooks/use-merged-refs.js";
import { findScroller, pageOf } from "../../lib/scroll-range.js";
import { MessageAction } from "./message-actions.js";
import { ToolbarGroup, type ToolbarGroupProps } from "./toolbar.js";

export interface MessageVersionsOwnProps {
  /** How many versions there are. With fewer than two it shows nothing. */
  count: number;
  /** The one that is shown, from 0. Use it with `onIndexChange`. */
  index?: number | undefined;
  /** The one that is shown at first. Default: the last. */
  defaultIndex?: number | undefined;
  /** Called with the version to show. Show it at once: the row then stays where it is on the screen. */
  onIndexChange?: ((index: number) => void) | undefined;
  /** The name of the two buttons together. Default `"Versions"`. */
  label?: string | undefined;
  /** Default `"Previous version"`. */
  previousLabel?: string | undefined;
  /** Default `"Next version"`. */
  nextLabel?: string | undefined;
  /** What stands between the buttons. `index` counts from 0. Default `"2 / 3"`. */
  format?: ((index: number, count: number) => string) | undefined;
  /**
   * The same for screen readers, also after each step. It can say what sets a version apart: "2 of 3, by
   * the large model". Default `"Version 2 of 3"`.
   */
  describe?: ((index: number, count: number) => string) | undefined;
}

export type MessageVersionsProps = MessageVersionsOwnProps &
  Omit<ToolbarGroupProps, keyof MessageVersionsOwnProps | "children">;

/** Scrolls what is around the row until its top is back where it was. */
function holdAt(row: Element, top: number) {
  for (let from = row; ; ) {
    const off = row.getBoundingClientRect().top - top;
    if (Math.abs(off) < 1) return;
    const box = findScroller(from, "y") ?? pageOf(row);
    // "instant", or a page with smooth scrolling would show the way there.
    box.scrollBy({ top: off, behavior: "instant" });
    if (box === pageOf(row)) return;
    from = box;
  }
}

/**
 * Goes through the versions of an answer that was asked for again, or of a question that was changed. It
 * stands in MessageActions, first or alone, and keeps no texts: your app shows the one that is asked for.
 */
export const MessageVersions = forwardRef<HTMLDivElement, MessageVersionsProps>(
  function MessageVersions(
    {
      count,
      index,
      defaultIndex = count - 1,
      onIndexChange,
      label = "Versions",
      previousLabel = "Previous version",
      nextLabel = "Next version",
      format = (index, count) => `${index + 1} / ${count}`,
      describe = (index, count) => `Version ${index + 1} of ${count}`,
      ...props
    },
    ref,
  ) {
    const [asked, setAsked] = useControllableState({
      value: index,
      defaultValue: defaultIndex,
      onValueChange: onIndexChange,
      name: "index",
    });
    const at = Math.min(Math.max(0, Math.trunc(asked) || 0), count - 1);
    const { announce, region } = useAnnounce({ delay: 100 });
    const row = useRef<HTMLDivElement>(null);
    const setRow = useMergedRefs<HTMLDivElement>(row, ref);

    /** Where the row stood as somebody pressed. */
    const stood = useRef<number | undefined>(undefined);
    const go = (to: number) => {
      stood.current = row.current?.getBoundingClientRect().top;
      // An app that has to fetch the version shows it later, when people may have scrolled on.
      requestAnimationFrame(() => {
        stood.current = undefined;
      });
      setAsked(to);
      announce(describe(to, count));
    };
    // The next version may be shorter, and a second press would miss the button.
    useIsomorphicLayoutEffect(() => {
      if (row.current && stood.current !== undefined) holdAt(row.current, stood.current);
    }, [at]);

    if (!(count > 1)) return null;
    return (
      <ToolbarGroup ref={setRow} data-slot="message-versions" label={label} {...props}>
        <MessageAction
          label={previousLabel}
          icon={
            <ChevronLeftIcon
              aria-hidden="true"
              data-slot="message-versions-icon"
              className="rtl:-scale-x-100"
            />
          }
          disabled={at === 0}
          onClick={() => go(at - 1)}
        />
        <span
          data-slot="message-versions-position"
          className="grid justify-items-center whitespace-nowrap text-muted-foreground text-xs tabular-nums"
        >
          <span
            aria-hidden="true"
            data-slot="message-versions-figures"
            className="col-start-1 row-start-1"
          >
            {format(at, count)}
          </span>
          {/* As wide as the widest, so that the buttons stay under the pointer from 9 to 10. */}
          <span
            aria-hidden="true"
            data-slot="message-versions-room"
            className="invisible col-start-1 row-start-1"
          >
            {format(count - 1, count)}
          </span>
          <span data-slot="message-versions-words" className="sr-only">
            {describe(at, count)}
          </span>
        </span>
        <MessageAction
          label={nextLabel}
          icon={
            <ChevronRightIcon
              aria-hidden="true"
              data-slot="message-versions-icon"
              className="rtl:-scale-x-100"
            />
          }
          disabled={at === count - 1}
          onClick={() => go(at + 1)}
        />
        {region}
      </ToolbarGroup>
    );
  },
);
