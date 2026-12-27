import type { GridColumns } from "./data-grid-columns.js";

/** What the cells of a data grid and its header look like in the same way. */

const rem = (px: number) => `${px / 16}rem`;

/** In px at the usual size of text. */
export const rowHeights = { sm: 28, md: 36, lg: 44 };

/** So many rows a server draws: what the height has room for, or 20 where it goes by the window. */
export function firstRows(height: number | string, size: keyof typeof rowHeights): number {
  const [, amount, unit] = /^(\d+(?:\.\d+)?|\.\d+)(px|rem)?$/.exec(String(height)) ?? [];
  const px = Number(amount) * (unit === "rem" ? 16 : 1);
  return Math.min(20, Math.ceil(px / rowHeights[size]) || 20);
}

export const cellHeights = { sm: "h-7 text-xs", md: "h-9 text-sm", lg: "h-11 text-sm" };
export const cellRoom = { sm: "px-1.5", md: "px-2", lg: "px-3" };
export const cellLines = {
  grid: "border-border border-b-(length:--glowyx-line,1px) border-e-(length:--glowyx-line,1px)",
  rows: "border-border border-b-(length:--glowyx-line,1px)",
};
/** The frame of the cell somebody is on: strong while the focus is there, and a thin trace of it after. */
export const cellFrame =
  "outline-ring -outline-offset-1 data-active:outline-1 focus-within:-outline-offset-2 focus-within:outline-2 forced-colors:outline-[Highlight]";
/** The numbers of the rows. */
export const numberCell =
  "sticky start-0 select-none bg-muted p-0 text-center font-normal text-muted-foreground tabular-nums";

/**
 * The line that the other columns go under. At the end it lies over that of the column before it, for as long as this
 * one stands beside it.
 */
const pinLine = {
  start: "border-border border-e-(length:--glowyx-line,1px)",
  end: "border-border shadow-[calc(-1*var(--glowyx-line,1px))_0_var(--border)] rtl:shadow-[var(--glowyx-line,1px)_0_var(--border)] forced-colors:border-s-(length:--glowyx-line,1px)",
};

/** Where a column stays that the others scroll under. */
export function pinOf({ starts, pins }: GridColumns, at: number) {
  const count = starts.length - 1;
  if (at < pins.start) {
    const line = at === pins.start - 1 && pinLine.start;
    return { side: "start", line, style: { insetInlineStart: rem(starts[at] ?? 0) } };
  }
  if (at < count - pins.end) return undefined;
  const line = at === count - pins.end && pinLine.end;
  const after = (starts[count] ?? 0) - (starts[at + 1] ?? 0);
  return { side: "end", line, style: { insetInlineEnd: rem(after) } };
}

/** How far a remark stands from its cell, in px. */
const GAP = 4;

/**
 * Moves what hangs out of a cell back into the box that the rows scroll in, or people would write and read past its
 * edge. With `isBelow` it goes above the cell where it has no room below it.
 */
export function keepInside(element: HTMLElement, isBelow = false) {
  const box = element.closest("[data-slot=data-grid-scroller]");
  const cell = element.closest("[data-grid-cell]");
  if (!box || !cell) return;
  Object.assign(element.style, { translate: "", maxWidth: "" });
  const edge = box.getBoundingClientRect();
  const left = edge.left + box.clientLeft;
  const right = left + box.clientWidth;
  if (element.offsetWidth > box.clientWidth) element.style.maxWidth = `${box.clientWidth}px`;
  const own = element.getBoundingClientRect();
  // It isn't shown now.
  if (own.width === 0) return;
  const x = own.right > right ? right - own.right : Math.max(0, left - own.left);
  const { top } = cell.getBoundingClientRect();
  const head = box.querySelector("thead")?.getBoundingClientRect().bottom ?? edge.top;
  const isCut = isBelow && own.bottom > edge.bottom && top - GAP - own.height > head;
  const y = isCut ? top - GAP - own.bottom : 0;
  if (x || y) element.style.translate = `${x}px ${y}px`;
}
