"use client";

import {
  type FocusEvent,
  type HTMLAttributes,
  type KeyboardEvent,
  type MouseEvent,
  type PointerEvent as ReactPointerEvent,
  type RefCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import { isApple } from "../lib/hotkey.js";
import { tabbableIn } from "../lib/tabbable.js";
import { useControllableState } from "./use-controllable-state.js";
import { useIsomorphicLayoutEffect } from "./use-isomorphic-layout-effect.js";
import { useStableCallback } from "./use-stable-callback.js";

export interface CellPosition {
  /** From 0. The header row is -1. */
  row: number;
  /** From 0, at the side where reading starts. */
  column: number;
}

/** A rectangle of cells. `start` is always the corner with the lower numbers. */
export interface CellRange {
  start: CellPosition;
  /** The last cell that belongs to it. */
  end: CellPosition;
}

export interface UseGridCellsOptions {
  /** How many rows there are, without the header, and also those that aren't drawn. */
  rowCount: number;
  columnCount: number;
  /** Whether a header row belongs to the grid, as row -1: Up from the first row reaches it. Default `false`. */
  headerRow?: boolean | undefined;
  /** The cell that Tab reaches, when you hold it yourself. */
  active?: CellPosition | undefined;
  /** Default: the first cell. */
  defaultActive?: CellPosition | undefined;
  onActiveChange?: ((active: CellPosition) => void) | undefined;
  /** The marked cells, when you hold them yourself. `null` for none. */
  range?: CellRange | null | undefined;
  /** Default `null`. */
  defaultRange?: CellRange | null | undefined;
  onRangeChange?: ((range: CellRange | null) => void) | undefined;
  /**
   * What can be marked: nothing, the one cell that somebody is on, or a range by dragging and with
   * Shift. Default `"none"`.
   */
  selection?: "none" | "cell" | "range" | undefined;
  /** How many rows PageUp and PageDown go. Default 10. */
  pageRows?: number | undefined;
  /**
   * Called with a cell before it takes the focus from the keyboard. Scroll it into view where the
   * browser can't: rows that aren't drawn yet, or parts of the grid that cover it. The focus waits
   * until the cell is there.
   */
  onReveal?: ((cell: CellPosition) => void) | undefined;
  /**
   * Called when somebody wants to change a cell: by F2 or Enter, or by a letter, which then is
   * `firstKey` and what the new text begins with.
   */
  onEdit?: ((cell: CellPosition, firstKey?: string) => void) | undefined;
}

type Attributes = HTMLAttributes<HTMLElement>;

/** For the element with `role="grid"`. */
export interface GridCellsGridProps
  extends Required<
    Pick<
      Attributes,
      "role" | "onKeyDownCapture" | "onKeyDown" | "onFocus" | "onBlur" | "onMouseDown"
    >
  > {
  ref: RefCallback<HTMLElement>;
  "aria-multiselectable": true | undefined;
  "data-grid-cells": "";
}

/** For a cell. No functions are in it, so a row can be memoised. */
export interface GridCellsCellProps {
  tabIndex: 0 | -1;
  "aria-selected": boolean | undefined;
  "data-active": "" | undefined;
  "data-selected": "" | undefined;
  "data-grid-cell": string;
}

/** For the round handle at a corner of the range. */
export interface GridCellsHandleProps
  extends Required<Pick<Attributes, "aria-hidden" | "style" | "onPointerDown">> {
  "data-range-handle": "start" | "end";
}

export interface UseGridCellsReturn {
  /** For the element round all cells, the header's too. */
  gridProps: GridCellsGridProps;
  /** For each cell, and for the header's with `row: -1`. */
  cellProps: (cell: CellPosition) => GridCellsCellProps;
  /**
   * For something to pull a range larger with a finger, whose drag scrolls the grid otherwise. Draw one
   * in the cell at each end of `range`.
   */
  handleProps: (corner: "start" | "end") => GridCellsHandleProps;
  /** The cell that Tab reaches, inside the grid as it is now. `null` while there is none. */
  active: CellPosition | null;
  range: CellRange | null;
  /** Marks nothing. */
  clear: () => void;
  /** Goes to a cell, such as the next one down after an edit. */
  focus: (cell: CellPosition) => void;
}

const GRID = "[data-grid-cells]";
const CELL = "[data-grid-cell]";
/** What can stand in the Tab order by itself. */
const CONTROLS =
  "a[href],button,input,select,textarea,summary,iframe,audio[controls],video[controls],[contenteditable],[tabindex]";
/** What does something of its own with the arrow keys or with letters. */
const NEEDS_KEYS = [
  "input:not([type=checkbox],[type=button],[type=submit],[type=reset],[type=image],[type=file],[type=color])",
  "select,textarea,iframe,audio,video",
  "[contenteditable]:not([contenteditable=false])",
  ...["textbox", "searchbox", "combobox", "spinbutton", "slider", "radio", "listbox", "tab"].map(
    (role) => `[role=${role}]`,
  ),
  // Its list or menu is open.
  "[aria-expanded=true][aria-haspopup]",
].join();

/** How near the edge of a box a drag has to come to scroll it, in px. */
const EDGE = 28;

const isSame = (a: CellPosition | null, b: CellPosition | null) =>
  a === b || (a?.row === b?.row && a?.column === b?.column);
const nameOf = ({ row, column }: CellPosition) => `${row}:${column}`;
const between = (value: number, low: number, high: number) =>
  Math.max(low, Math.min(Math.trunc(value) || 0, high));

/** The rectangle between any two corners. */
const box = (a: CellPosition, b: CellPosition): CellRange => ({
  start: { row: Math.min(a.row, b.row), column: Math.min(a.column, b.column) },
  end: { row: Math.max(a.row, b.row), column: Math.max(a.column, b.column) },
});
const holds = ({ start, end }: CellRange, { row, column }: CellPosition) =>
  row >= start.row && row <= end.row && column >= start.column && column <= end.column;

/** The corner across from the cell somebody is on, from which a range grows. */
function anchorOf(range: CellRange | null, active: CellPosition): CellPosition {
  if (!range) return active;
  const across = (axis: "row" | "column") => {
    const [low, high, at] = [range.start[axis], range.end[axis], active[axis]];
    return at === low ? high : at === high ? low : at;
  };
  return { row: across("row"), column: across("column") };
}

/** The element with the focus, in a shadow root too. */
const focusedIn = (root: Element) => (root.getRootNode() as Document | ShadowRoot).activeElement;

// ---- One Tab stop.

/** The `tabindex` that a control had before it was taken out of the Tab order. */
const taken = new WeakMap<Element, string | null>();

function putBack(control: Element) {
  const before = taken.get(control);
  if (before === undefined) return;
  taken.delete(control);
  if (before === null) control.removeAttribute("tabindex");
  else control.setAttribute("tabindex", before);
}

function takeOut(control: Element) {
  const now = control.getAttribute("tabindex");
  if (now?.startsWith("-")) return;
  taken.set(control, now);
  control.setAttribute("tabindex", "-1");
}

function setTabIndex(cell: Element | null, index: string) {
  if (cell && cell.getAttribute("tabindex") !== index) cell.setAttribute("tabindex", index);
}

/** Something that scrolls and hasn't come to its end that way. */
function canScroll(element: Element, axis: "x" | "y", by: number): boolean {
  const isPage = element === element.ownerDocument.scrollingElement;
  const style = getComputedStyle(element);
  if (!isPage && !/auto|scroll/.test(axis === "x" ? style.overflowX : style.overflowY))
    return false;
  const [at, most] =
    axis === "x"
      ? [Math.abs(element.scrollLeft), element.scrollWidth - element.clientWidth]
      : [element.scrollTop, element.scrollHeight - element.clientHeight];
  const isBack = axis === "x" && style.direction === "rtl" ? by > 0 : by < 0;
  return isBack ? at > 0 : at < most - 1;
}

/** The part of the window that an element shows itself in. */
function windowOf(element: Element) {
  const { clientWidth, clientHeight } = element.ownerDocument.documentElement;
  if (element === element.ownerDocument.scrollingElement) {
    return { left: 0, top: 0, right: clientWidth, bottom: clientHeight };
  }
  const { left, top, right, bottom } = element.getBoundingClientRect();
  return {
    left: Math.max(0, left),
    top: Math.max(0, top),
    right: Math.min(clientWidth, right),
    bottom: Math.min(clientHeight, bottom),
  };
}

/** How far to scroll in a frame for a pointer at `at`: the nearer to the edge or past it, the faster. */
function pull(at: number, start: number, end: number): number {
  const edge = Math.min(EDGE, (end - start) / 4);
  if (at < start + edge) return -Math.min(20, Math.ceil((start + edge - at) / 3));
  if (at > end - edge) return Math.min(20, Math.ceil((at - end + edge) / 3));
  return 0;
}

/**
 * Makes one Tab stop of a grid and moves the focus between its cells, with the keys of the ARIA grid
 * pattern. It can mark a range of cells, and passes the focus on to what stands in a cell. It knows
 * nothing of your columns and data, and draws nothing.
 */
export function useGridCells(options: UseGridCellsOptions): UseGridCellsReturn {
  const { rowCount, columnCount, headerRow = false, selection = "none", pageRows = 10 } = options;
  const { onReveal, onEdit } = options;
  const [ownActive, setOwnActive] = useControllableState<CellPosition>({
    value: options.active,
    defaultValue: options.defaultActive ?? { row: 0, column: 0 },
    onValueChange: options.onActiveChange,
    name: "active",
  });
  const [ownRange, setOwnRange] = useControllableState<CellRange | null>({
    value: options.range,
    defaultValue: options.defaultRange ?? null,
    onValueChange: options.onRangeChange,
    name: "range",
  });

  const firstRow = headerRow ? -1 : 0;
  const isEmpty = columnCount < 1 || rowCount - 1 < firstRow;
  const clamp = ({ row, column }: CellPosition, first = firstRow): CellPosition => ({
    row: between(row, first, rowCount - 1),
    column: between(column, 0, columnCount - 1),
  });
  // Rows may have gone since. What is held stays, so that they are found again when they come back.
  const active = isEmpty ? null : clamp(ownActive);
  const range =
    selection === "none" ||
    rowCount < 1 ||
    columnCount < 1 ||
    !ownRange ||
    ownRange.start.row >= rowCount ||
    ownRange.start.column >= columnCount
      ? null
      : { start: clamp(ownRange.start, 0), end: clamp(ownRange.end, 0) };

  const held = useRef({
    root: null as HTMLElement | null,
    observer: null as MutationObserver | null,
    /** Whether the focus is in the grid. Something that is taken away while it has the focus says no goodbye. */
    isInside: false,
    /** A cell that isn't drawn yet and gets the focus when it is. */
    wanted: null as CellPosition | null,
    /** A cell that Tab reaches in place of the active one, which isn't drawn. */
    standIn: null as Element | null,
    endDrag: null as (() => void) | null,
  });

  const setActive = (next: CellPosition) =>
    setOwnActive((last) => (isSame(last, next) ? last : next));
  const setRange = (next: CellRange | null) =>
    setOwnRange((last) =>
      last && next && isSame(last.start, next.start) && isSame(last.end, next.end) ? last : next,
    );

  /** The cell of this grid that something stands in. One of a grid inside a cell is that grid's. */
  function cellOf(target: EventTarget | null): HTMLElement | null {
    const cell = (target as Element | null)?.closest?.<HTMLElement>(CELL);
    return cell && cell.closest(GRID) === held.current.root ? cell : null;
  }
  const placeOf = (cell: Element): CellPosition => {
    const [row, column] = (cell.getAttribute("data-grid-cell") ?? "").split(":").map(Number);
    return { row: row ?? 0, column: column ?? 0 };
  };
  function find(cell: CellPosition): HTMLElement | null {
    const all = held.current.root?.querySelectorAll<HTMLElement>(
      `[data-grid-cell="${nameOf(cell)}"]`,
    );
    return [...(all ?? [])].find((each) => cellOf(each) === each) ?? null;
  }

  /** What Tab could stop at in a cell. That of a grid inside it is left out. */
  const controlsOf = (cell: Element) =>
    [...cell.querySelectorAll(CONTROLS)].filter((control) => cellOf(control) === cell);

  /** The one control of a cell that leaves the arrow keys to the grid: it takes the cell's focus. */
  function onlyControl(cell: Element): HTMLElement | undefined {
    const [first, second] = tabbableIn(cell);
    return second || first?.matches(NEEDS_KEYS) ? undefined : first;
  }

  /** Leaves one stop for Tab in the whole grid: the active cell, or what is used in it. */
  const arrange = useStableCallback((focused: Element | null) => {
    const { root, observer } = held.current;
    if (!root) return;
    const cell = active && find(active);
    for (const each of root.querySelectorAll(CELL)) {
      if (cellOf(each) === each) controlsOf(each).forEach(each === cell ? putBack : takeOut);
    }
    if (cell) {
      const isUsed = focused !== null && focused !== cell && cell.contains(focused);
      if (!isUsed && !onlyControl(cell)) {
        controlsOf(cell).forEach(takeOut);
        setTabIndex(cell, "0");
      } else setTabIndex(cell, "-1");
    }
    // Tab has to find the grid also while somebody has scrolled far away from the active cell.
    const standIn = cell
      ? null
      : ([...root.querySelectorAll(CELL)].find((each) => cellOf(each) === each) ?? null);
    if (held.current.standIn !== standIn && held.current.standIn !== cell)
      setTabIndex(held.current.standIn, "-1");
    setTabIndex(standIn, "0");
    held.current.standIn = standIn;
    // What was changed here is no news.
    observer?.takeRecords();
  });

  /** Gives the focus to the cell that waits for it, or that has lost it. */
  const settle = useStableCallback(() => {
    const { root, isInside, wanted, endDrag } = held.current;
    if (!root || endDrag || !active) return;
    if (wanted) {
      const cell = isSame(wanted, active) ? find(wanted) : null;
      if (cell) {
        held.current.wanted = null;
        cell.focus();
      }
      return;
    }
    if (!isInside) return;
    const focused = focusedIn(root);
    const place = cellOf(focused);
    // A browser takes the focus from a disabled button too, but only a moment later.
    const isLost =
      !focused || focused === root.ownerDocument.body || (place && focused.matches(":disabled"));
    // Its rows have gone, or were sorted: the active cell stays where it was on the page.
    if (isLost || (place && !isSame(placeOf(place), active))) {
      find(active)?.focus({ preventScroll: true });
    }
  });

  useIsomorphicLayoutEffect(() => {
    settle();
    if (held.current.root) arrange(focusedIn(held.current.root));
  });

  // Held as state, so that another element is found, whatever `render` does.
  const [element, setElement] = useState<HTMLElement | null>(null);
  useIsomorphicLayoutEffect(() => {
    held.current.root = element;
    if (!element) return;
    arrange(focusedIn(element));
    if (typeof MutationObserver === "undefined") return;
    // A cell may render by itself, and its controls come and go.
    const observer = new MutationObserver(() => {
      settle();
      arrange(focusedIn(element));
    });
    observer.observe(element, {
      subtree: true,
      childList: true,
      attributeFilter: ["tabindex", "disabled", "hidden"],
    });
    held.current.observer = observer;
    return () => {
      observer.disconnect();
      held.current.observer = null;
      held.current.root = null;
    };
  }, [element, arrange, settle]);

  useEffect(() => () => held.current.endDrag?.(), []);

  // ---- Moving.

  function go(to: CellPosition, extend = false, isAsked = false) {
    if (!active) return;
    const marks = selection !== "none";
    const grows = extend && selection === "range";
    const next = clamp(to, grows ? 0 : firstRow);
    if (grows) {
      const from = anchorOf(range, clamp(active, 0));
      const now = range ?? { start: next, end: next };
      const whole = box(from, next);
      // What was marked across stays, such as a whole row that grows downwards.
      const axis = (name: "row" | "column") => (next[name] === active[name] && range ? now : whole);
      setRange({
        start: { row: axis("row").start.row, column: axis("column").start.column },
        end: { row: axis("row").end.row, column: axis("column").end.column },
      });
    } else if (marks) setRange(next.row < 0 ? null : { start: next, end: next });
    if (isSame(next, active) && !isAsked) return;
    onReveal?.(next);
    setActive(next);
    held.current.wanted = next;
    const cell = find(next);
    if (cell) {
      held.current.wanted = null;
      cell.focus();
    }
  }

  /** Whether the keys belong to what is in the cell: to a field, or to one of several controls. */
  const isBusy = (cell: Element, target: Element) =>
    target !== cell && onlyControl(cell) !== target;

  function onKeyDownCapture(event: KeyboardEvent<HTMLElement>) {
    const target = event.target as Element;
    const cell = cellOf(target);
    if (!cell || !active || isBusy(cell, target) || event.nativeEvent.isComposing) return;
    if (target.matches(NEEDS_KEYS)) return;
    const { key, shiftKey } = event;
    const { row, column } = active;
    const control = event.ctrlKey || event.metaKey;
    const done = () => {
      event.preventDefault();
      // A button that opens a menu with Down stands in the way otherwise. What isn't a key of the grid goes on.
      event.stopPropagation();
    };

    const isTyped =
      [...key].length === 1 &&
      key !== " " &&
      ((!control && (!event.altKey || isApple())) || event.getModifierState("AltGraph"));
    if (isTyped) {
      if (!onEdit || row < 0) return;
      done();
      onEdit(active, key);
      return;
    }
    if (event.altKey) return;

    const isRtl = getComputedStyle(cell).direction === "rtl";
    const last = { row: rowCount - 1, column: columnCount - 1 };
    // With Ctrl as far as there are cells: a number past the end is the end.
    const far = control ? rowCount + columnCount : 1;
    const arrows = {
      ArrowUp: { row: control ? Math.min(row, 0) : row - 1, column },
      ArrowDown: { row: row + far, column },
      ArrowLeft: { row, column: column + (isRtl ? far : -far) },
      ArrowRight: { row, column: column + (isRtl ? -far : far) },
    };
    const moves: Record<string, CellPosition | undefined> = control
      ? { ...arrows, Home: { row: 0, column: 0 }, End: last }
      : {
          ...arrows,
          Home: { row, column: 0 },
          End: { row, column: last.column },
          // They go through the rows. Only Up reaches the header.
          PageUp: { row: Math.min(row, Math.max(0, row - pageRows)), column },
          PageDown: { row: row + pageRows, column },
        };
    const to = Object.hasOwn(moves, key) ? moves[key] : undefined;
    if (to) {
      done();
      go(to, shiftKey);
      return;
    }

    if (selection === "range" && rowCount > 0) {
      const isAll = control && !shiftKey && key.toLowerCase() === "a";
      const isColumn = key === " " && event.ctrlKey && !shiftKey;
      const isRow = key === " " && shiftKey && !control && row >= 0;
      if (isAll || isColumn || isRow) {
        done();
        setRange({
          start: { row: isRow ? row : 0, column: isColumn ? column : 0 },
          end: { row: isRow ? row : last.row, column: isColumn ? column : last.column },
        });
        return;
      }
    }
    if (control || shiftKey) return;
    if (key === "Escape" && range) {
      done();
      // Of a drag too, or the next move of the mouse would mark again.
      held.current.endDrag?.();
      setRange(null);
    } else if (key === "F2" || (key === "Enter" && target === cell)) {
      // They are out of the Tab order until somebody is in the cell.
      if (target === cell) controlsOf(cell).forEach(putBack);
      const [first] = target === cell ? tabbableIn(cell) : [];
      if (first) {
        done();
        first.focus();
      } else if (onEdit && row >= 0) {
        done();
        onEdit(active);
      }
    }
  }

  // After the control's own answer to Escape, such as closing its list.
  function onKeyDown(event: KeyboardEvent<HTMLElement>) {
    const target = event.target as Element;
    const cell = cellOf(target);
    if (event.key !== "Escape" || !cell || event.defaultPrevented) return;
    if (!isBusy(cell, target) || target.getAttribute("aria-expanded") === "true") return;
    if (event.nativeEvent.isComposing) return;
    event.preventDefault();
    event.stopPropagation();
    cell.focus();
  }

  function onFocus(event: FocusEvent<HTMLElement>) {
    // What opens from a cell, such as a menu, is React's child of it and stands elsewhere on the page.
    if (!held.current.root?.contains(event.target)) return;
    held.current.isInside = true;
    const cell = cellOf(event.target);
    if (!cell || held.current.endDrag) return;
    const place = placeOf(cell);
    held.current.wanted = null;
    setActive(place);
    // Its controls are taken out of the Tab order until this cell is the active one.
    controlsOf(cell).forEach(putBack);
    const only = event.target === cell ? onlyControl(cell) : undefined;
    if (only) only.focus();
    else if (active && isSame(place, active)) arrange(event.target);
  }

  function onBlur(event: FocusEvent<HTMLElement>) {
    const { root } = held.current;
    if (!root?.contains(event.target)) return;
    const next = event.relatedTarget as Element | null;
    if (next && root.contains(next)) return;
    held.current.isInside = false;
    held.current.wanted = null;
    arrange(null);
  }

  // ---- Marking with a pointer.

  /** The cell under a pointer, or the nearest one while it is outside the grid. */
  function cellAt(x: number, y: number): CellPosition | null {
    const { root } = held.current;
    if (!root) return null;
    let area = windowOf(root);
    for (let at = root.parentElement; at; at = at.parentElement) {
      if (!/auto|scroll|hidden|clip/.test(getComputedStyle(at).overflow)) continue;
      const own = windowOf(at);
      area = {
        left: Math.max(area.left, own.left),
        top: Math.max(area.top, own.top),
        right: Math.min(area.right, own.right),
        bottom: Math.min(area.bottom, own.bottom),
      };
    }
    const page = root.getRootNode() as Document | ShadowRoot;
    const left = Math.max(area.left + 2, Math.min(x, area.right - 2));
    const top = Math.max(area.top + 2, Math.min(y, area.bottom - 2));
    let cell = cellOf(page.elementFromPoint(left, top));
    // Below a header that stays while the rows scroll.
    if (cell && placeOf(cell).row < 0) {
      cell = cellOf(page.elementFromPoint(left, cell.getBoundingClientRect().bottom + 2));
    }
    const place = cell && placeOf(cell);
    return place && place.row >= 0 ? place : null;
  }

  const cellUnder = useStableCallback(cellAt);
  const markTo = useStableCallback((anchor: CellPosition, place: CellPosition) => {
    setActive(place);
    setRange(box(anchor, place));
  });
  const land = useStableCallback(() => {
    if (active) find(active)?.focus({ preventScroll: true });
  });

  /** Follows a pointer that is down, and scrolls what it comes to the edge of. */
  function drag(kind: "mouse" | "pointer", anchor: CellPosition, x: number, y: number) {
    const { root } = held.current;
    if (!root) return;
    held.current.endDrag?.();
    const page = root.ownerDocument;
    let point = { x, y };
    let moved = false;
    let frame = 0;

    const scroll = () => {
      let scrolled = false;
      for (const axis of ["x", "y"] as const) {
        for (let at: Element | null = root; at; at = at.parentElement) {
          const { left, right, top, bottom } = windowOf(at);
          const by = axis === "x" ? pull(point.x, left, right) : pull(point.y, top, bottom);
          if (!by || !canScroll(at, axis, by)) continue;
          at.scrollBy(axis === "x" ? { left: by } : { top: by });
          scrolled = true;
          break;
        }
      }
      return scrolled;
    };
    const mark = () => {
      const place = cellUnder(point.x, point.y);
      if (place) markTo(anchor, place);
    };
    const tick = () => {
      frame = requestAnimationFrame(tick);
      if (moved && scroll()) mark();
    };
    const move = (event: Event) => {
      const { clientX, clientY, buttons } = event as globalThis.MouseEvent;
      // Let go outside the window.
      if (buttons === 0) return end();
      moved = true;
      point = { x: clientX, y: clientY };
      mark();
    };
    const end = () => {
      cancelAnimationFrame(frame);
      page.removeEventListener(`${kind}move`, move);
      page.removeEventListener(`${kind}up`, end);
      page.removeEventListener("pointercancel", end);
      held.current.endDrag = null;
      if (moved) land();
    };
    page.addEventListener(`${kind}move`, move);
    page.addEventListener(`${kind}up`, end);
    page.addEventListener("pointercancel", end);
    frame = requestAnimationFrame(tick);
    held.current.endDrag = end;
  }

  // Not pointerdown: a finger's comes before it is known whether it scrolls, its mousedown after a tap.
  function onMouseDown(event: MouseEvent<HTMLElement>) {
    const cell = cellOf(event.target);
    if (!cell || !active || selection === "none") return;
    const place = placeOf(cell);
    const only = { start: place, end: place };
    if (event.button !== 0 || (event.ctrlKey && isApple())) {
      // A menu for the marked cells.
      if (place.row >= 0 && !(range && holds(range, place))) setRange(only);
      return;
    }
    if (place.row < 0) return;
    const control = (event.target as Element).closest(CONTROLS);
    const isOnControl = control !== null && control !== cell && cell.contains(control);
    if (isOnControl || selection === "cell") {
      setRange(only);
      return;
    }
    // Or the browser marks the text. It then gives no focus either.
    event.preventDefault();
    const anchor = event.shiftKey ? anchorOf(range, clamp(active, 0)) : place;
    setActive(place);
    setRange(box(anchor, place));
    cell.focus({ preventScroll: true });
    drag("mouse", anchor, event.clientX, event.clientY);
  }

  return {
    gridProps: {
      role: "grid",
      ref: setElement,
      "aria-multiselectable": selection === "range" || undefined,
      "data-grid-cells": "",
      onKeyDownCapture,
      onKeyDown,
      onFocus,
      onBlur,
      onMouseDown,
    },
    cellProps(cell) {
      const isActive = active !== null && isSame(cell, active);
      const isMarked = range !== null && holds(range, cell);
      return {
        tabIndex: isActive ? 0 : -1,
        // A header isn't marked, and has no need to say so.
        "aria-selected": selection === "none" || cell.row < 0 ? undefined : isMarked,
        "data-active": isActive ? "" : undefined,
        "data-selected": isMarked ? "" : undefined,
        "data-grid-cell": nameOf(cell),
      };
    },
    handleProps: (corner) => ({
      "data-range-handle": corner,
      "aria-hidden": true,
      // The finger that takes hold of it doesn't scroll.
      style: { touchAction: "none" },
      onPointerDown(event: ReactPointerEvent<HTMLElement>) {
        if (!range || event.button !== 0) return;
        // No mousedown follows then, which would begin another range.
        event.preventDefault();
        event.stopPropagation();
        const anchor = corner === "end" ? range.start : range.end;
        drag("pointer", anchor, event.clientX, event.clientY);
      },
    }),
    active,
    range,
    clear: () => setRange(null),
    focus: (cell) => go(cell, false, true),
  };
}
