"use client";

import { cn } from "cn";
import { PlusIcon, SquareDashedMousePointerIcon, XIcon } from "lucide-react";
import type { KeyboardEvent, RefObject } from "react";
import { type SelectionRect, type SelectionSpan, shownSpan } from "../../lib/chart-selection.js";
import { round } from "../../lib/chart-utils.js";
import { Toggle } from "../ui/toggle.js";

export interface SelectionLayerProps {
  slot: string;
  /** The newest last. */
  rects: readonly SelectionRect[];
  /** How many rows are in them. */
  count: string;
  drawing: boolean;
  clearLabel: string;
  onClear: () => void;
}

const percent = (at: number) => `${round(at)}%`;

/** Shows itself while somebody can take it: under a mouse, and while the slider has the focus. */
const grip =
  "absolute size-2 -translate-x-1/2 -translate-y-1/2 rounded-full border border-(color:--glowyx-chart-selection-box-fill,--theme(--color-primary)) bg-card opacity-0 [transition:opacity_150ms] motion-reduce:[transition:none] forced-colors:border-[Highlight] [[data-slot$='-view']:has(:focus-visible)_&]:opacity-100 [[data-slot$='-view']:hover_&]:opacity-100 print:hidden";

/** The boxes over a plot, with a pill beside the newest that says how many are in. */
export function SelectionLayer({
  slot,
  rects,
  count,
  drawing,
  clearLabel,
  onClear,
}: SelectionLayerProps) {
  if (rects.length === 0) return null;
  const boxes = rects.map(({ x, y }) => {
    const { start: left, end: right } = shownSpan(x);
    const { start: top, end: bottom } = shownSpan(y);
    return { left, right, top, bottom, x, y };
  });
  const { left, right, top, x, y } = boxes[boxes.length - 1] as (typeof boxes)[number];
  const seen = ([from, to]: SelectionSpan) => [
    ...(from >= 0 && from <= 100 ? [0] : []),
    ...(to >= 0 && to <= 100 ? [100] : []),
  ];
  const across = seen(x);
  const down = seen(y);
  // At its sides and, where it has both, at its corners.
  const grips = [
    ...across.map((at) => [at, 50]),
    ...down.map((at) => [50, at]),
    ...across.flatMap((at) => down.map((other) => [at, other])),
  ];
  const beside = right < 85 ? "after" : left > 15 ? "before" : "in";
  return (
    <div
      data-slot={`${slot}-selection`}
      data-drawing={drawing ? "" : undefined}
      className="pointer-events-none absolute inset-0"
    >
      {boxes.map((box, i) => (
        <div
          // biome-ignore lint/suspicious/noArrayIndexKey: boxes have no names, and only their places change
          key={i}
          data-slot={`${slot}-selection-box`}
          className="absolute min-h-px min-w-px border border-(color:--glowyx-chart-selection-box-fill,--theme(--color-primary)) bg-(--glowyx-chart-selection-box-fill,--theme(--color-primary))/10 [print-color-adjust:exact] forced-colors:border-[Highlight] forced-colors:bg-transparent shadow-[0_0_8px_color-mix(in_oklch,var(--glowyx-chart-selection-box-fill,var(--primary))_calc(35%_*_var(--glow-dark,0)),transparent)]"
          style={{
            left: percent(box.left),
            top: percent(box.top),
            width: percent(box.right - box.left),
            height: percent(box.bottom - box.top),
          }}
        >
          {i === boxes.length - 1
            ? grips.map(([across, down]) => (
                <span
                  key={`${across} ${down}`}
                  data-slot={`${slot}-selection-grip`}
                  className={cn(grip, drawing && "opacity-100")}
                  style={{ left: `${across}%`, top: `${down}%` }}
                />
              ))
            : null}
        </div>
      ))}
      <div
        data-slot={`${slot}-selection-pill`}
        className={cn(
          "absolute flex h-6 items-center rounded-full border border-border bg-popover text-popover-foreground text-xs tabular-nums shadow-sm print:hidden",
          drawing ? "px-2" : "pointer-events-auto ps-2",
        )}
        style={{
          top: `min(${percent(top)}, 100% - 1.5rem)`,
          ...(beside === "before"
            ? { right: `calc(${percent(100 - left)} + 0.5rem)` }
            : beside === "after"
              ? { left: `calc(${percent(right)} + 0.5rem)` }
              : { right: `calc(${percent(100 - right)} + 0.5rem)`, marginTop: "0.5rem" }),
        }}
      >
        <span
          data-slot={`${slot}-selection-pill-count`}
          aria-hidden="true"
          suppressHydrationWarning
        >
          {count}
        </span>
        {drawing ? null : (
          <button
            type="button"
            data-slot={`${slot}-selection-clear`}
            aria-label={clearLabel}
            onClick={(event) => {
              // A press on the plot behind it would pick a point.
              event.stopPropagation();
              onClear();
            }}
            className="flex size-6 cursor-(--glowyx-cursor-action,pointer) items-center justify-center rounded-full text-muted-foreground hover:text-foreground focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring"
          >
            <XIcon
              data-slot={`${slot}-selection-clear-icon`}
              aria-hidden="true"
              className="size-3"
            />
          </button>
        )}
      </div>
    </div>
  );
}

export interface SelectionToolbarProps {
  slot: string;
  buttonRef: RefObject<HTMLButtonElement | null>;
  selecting: boolean;
  onSelectingChange: (selecting: boolean) => void;
  selectLabel: string;
  /** Whether a second box can be added. */
  adds: boolean;
  adding: boolean;
  onAddingChange: (adding: boolean) => void;
  addLabel: string;
  /** Such as "34 of 240 selected". */
  text: string | null;
  onKeyDown: (event: KeyboardEvent) => void;
}

/** The row above a plot: the button that turns drawing on, and how much is selected. */
export function SelectionToolbar({
  slot,
  buttonRef,
  selecting,
  onSelectingChange,
  selectLabel,
  adds,
  adding,
  onAddingChange,
  addLabel,
  text,
  onKeyDown,
}: SelectionToolbarProps) {
  return (
    <div
      data-slot={`${slot}-selection-toolbar`}
      className="flex min-w-0 items-center gap-1 [grid-area:above]"
    >
      <Toggle
        ref={buttonRef as RefObject<HTMLButtonElement>}
        size="sm"
        variant="outline"
        pressed={selecting}
        onPressedChange={onSelectingChange}
        onKeyDown={onKeyDown}
      >
        <SquareDashedMousePointerIcon aria-hidden="true" />
        {selectLabel}
      </Toggle>
      {adds ? (
        <Toggle
          size="icon-sm"
          variant="outline"
          aria-label={addLabel}
          pressed={adding}
          onPressedChange={onAddingChange}
          onKeyDown={onKeyDown}
        >
          <PlusIcon aria-hidden="true" />
        </Toggle>
      ) : null}
      {/* A text without room goes to a second line, which doesn't show: the pill has the number. A row that grew would move the plot under the pointer. */}
      <span
        data-slot={`${slot}-selection-status`}
        // The announcer and the summary say it.
        aria-hidden="true"
        className="flex h-5 min-w-0 flex-1 flex-wrap justify-end overflow-hidden text-muted-foreground text-sm tabular-nums leading-5"
      >
        <span data-slot={`${slot}-selection-room`} className="h-5 w-px" />
        <span
          data-slot={`${slot}-selection-count`}
          dir="auto"
          className="whitespace-nowrap"
          suppressHydrationWarning
        >
          {text}
        </span>
      </span>
    </div>
  );
}
