/**
 * What useListKeys reads from and writes to the page: the rows, their cells and the one Tab stop.
 * Kept free of "use client", as it needs a page only when it is called.
 */
import { tabbableIn } from "./tabbable.js";

const ROW = "[data-list-row]";
const CELL = "[data-list-cell]";
const LIST = "[data-list-keys]";
/** What can stand in the Tab order by itself. */
const CONTROLS =
  "a[href],button,input,select,textarea,summary,iframe,audio[controls],video[controls],[contenteditable],[tabindex]";
/** What does something of its own with the arrow keys. */
const NEEDS_KEYS = [
  "input:not([type=checkbox],[type=button],[type=submit],[type=reset],[type=image],[type=file],[type=color])",
  "select,textarea,iframe,audio,video",
  "[contenteditable]:not([contenteditable=false])",
  ...["textbox", "searchbox", "combobox", "spinbutton", "slider", "radio", "listbox"].map(
    (role) => `[role=${role}]`,
  ),
  "[aria-expanded=true][aria-haspopup]",
].join();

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

/** The one control of a cell that leaves the arrow keys to the list: it takes the cell's focus. */
function onlyControl(cell: Element): HTMLElement | undefined {
  const [first, second] = tabbableIn(cell);
  return second || first?.matches(NEEDS_KEYS) ? undefined : first;
}

export const focusedIn = (root: Element): Element | null =>
  (root.getRootNode() as Document | ShadowRoot).activeElement;

/** The row of this list that something stands in. One of a list inside a row is that list's. */
export function rowOf(list: Element | null, target: EventTarget | null): HTMLElement | null {
  const row = (target as Element | null)?.closest?.<HTMLElement>(ROW);
  return row && row.closest(LIST) === list ? row : null;
}

export const idOf = (row: Element): string => row.getAttribute("data-list-row") ?? "";

const cellsOf = (row: Element) =>
  [...row.querySelectorAll<HTMLElement>(CELL)].filter((cell) => cell.closest(ROW) === row);

export const nameOf = (cell: Element): string => cell.getAttribute("data-list-cell") ?? "";

const controlsOf = (list: Element, row: Element, cell: Element) =>
  [...cell.querySelectorAll(CONTROLS)].filter((control) => rowOf(list, control) === row);

/** Where a press or the focus is, and whether the keys there are the list's. */
export function placeOf(list: Element | null, target: EventTarget | null, hasColumns: boolean) {
  const row = rowOf(list, target);
  if (!row) return null;
  const element = target as HTMLElement;
  const cell = hasColumns ? cellsOf(row).find((each) => each.contains(element)) : row;
  const isStop =
    (element === cell || (cell !== undefined && onlyControl(cell) === element)) &&
    !element.matches(NEEDS_KEYS);
  return { row, id: idOf(row), cell, isStop };
}

/** Lets the focus into a cell that holds a field or several controls. `false` if there is none. */
export function enterCell(list: Element, row: Element, cell: Element): boolean {
  controlsOf(list, row, cell).forEach(putBack);
  const [first] = tabbableIn(cell);
  first?.focus();
  return first !== undefined;
}

/** Puts the focus on a row, or on the cell of it in `name`. `false` while it isn't drawn. */
export function focusRow(
  list: Element | null,
  id: string,
  name: string | null,
  preventScroll = false,
): boolean {
  const row = [...(list?.querySelectorAll<HTMLElement>(ROW) ?? [])].find(
    (each) => idOf(each) === id && rowOf(list, each) === each,
  );
  if (!list || !row) return false;
  const cell = name === null ? row : cellsOf(row).find((each) => nameOf(each) === name);
  if (!cell) return false;
  let control: HTMLElement | undefined;
  if (name !== null) {
    const controls = controlsOf(list, row, cell);
    controls.forEach(putBack);
    control = onlyControl(cell);
    if (!control) controls.forEach(takeOut);
  }
  (control ?? cell).focus({ preventScroll });
  return true;
}

/**
 * Leaves one stop for Tab in the whole list: the current row, or its cell in `column`, or what is used
 * in it. `column` is `null` in a list without columns.
 */
export function arrange(list: Element, current: string | null, column: string | null): void {
  const focused = focusedIn(list);
  for (const row of list.querySelectorAll<HTMLElement>(ROW)) {
    if (rowOf(list, row) !== row) continue;
    for (const cell of column === null ? [row] : cellsOf(row)) {
      const controls = controlsOf(list, row, cell);
      if (idOf(row) !== current || (column !== null && nameOf(cell) !== column)) {
        controls.forEach(takeOut);
        cell.tabIndex = -1;
        continue;
      }
      // Back first: what was taken out isn't found.
      controls.forEach(putBack);
      const only = column === null ? undefined : onlyControl(cell);
      const isUsed = focused !== cell && cell.contains(focused);
      if (!only && !isUsed) controls.forEach(takeOut);
      cell.tabIndex = only || isUsed ? -1 : 0;
    }
  }
}

/** The row to take the place of `gone`: the next that is still there, else the one before. */
export function successor<Id>(before: readonly Id[], now: readonly Id[], gone: Id): Id | null {
  const left = new Set(now);
  const at = before.indexOf(gone);
  return (
    before.slice(at + 1).find((id) => left.has(id)) ??
    before
      .slice(0, at)
      .reverse()
      .find((id) => left.has(id)) ??
    now[0] ??
    null
  );
}

/** Gives the focus to what stands where the list was, such as a heading. */
export function focusInstead(target: HTMLElement): void {
  if (!target.hasAttribute("tabindex")) target.tabIndex = -1;
  target.focus();
}

/** What the hook keeps from one draw to the next without drawing for it. */
export interface ListKeysHeld<Id extends string = string> {
  /** The rows of the last draw, to find what follows one that has gone. */
  ids: readonly Id[];
  /** Whether the focus is in the list. A row that goes with it says no goodbye. */
  isInside: boolean;
  /** A row that isn't drawn yet and gets the focus when it is. */
  wanted: Id | null;
  wantedColumn: string | null;
  /** Where Shift extends from, and what was chosen beside it. */
  anchor: { id: Id; base: readonly Id[] } | null;
  /** Actions that are running, by key and row. */
  running: Set<string>;
}

/**
 * After a draw: makes another row current when the current one has gone, leaves one Tab stop, and
 * brings back a focus that has dropped on the page.
 */
export function settleList<Id extends string>(
  held: ListKeysHeld<Id>,
  list: HTMLElement | null,
  draw: {
    ids: readonly Id[];
    /** What was asked for, which may not be among the rows any more. */
    current: Id | null;
    column: string | null;
    setCurrent: (id: Id | null) => void;
    emptyFocus: { readonly current: HTMLElement | null } | undefined;
    arrange: () => void;
  },
): void {
  const { ids, current, column } = draw;
  const before = held.ids;
  held.ids = ids;
  const page = list?.ownerDocument ?? (typeof document === "undefined" ? null : document);
  // A row that was moved or taken away has dropped the focus on the page.
  const focused = list?.isConnected ? focusedIn(list) : page?.activeElement;
  const isLost = !focused || focused === page?.body;

  if (current !== null && !ids.includes(current) && before.includes(current)) {
    const next = successor(before, ids, current);
    draw.setCurrent(next);
    // The next draw brings the focus there.
    if (next !== null) return;
  }
  if (ids.length === 0) {
    const target = draw.emptyFocus?.current;
    if (held.isInside && isLost && target) {
      focusInstead(target);
      held.isInside = false;
    }
    return;
  }
  draw.arrange();
  const stop = current !== null && ids.includes(current) ? current : (ids[0] as Id);
  if (held.wanted !== null) {
    if (focusRow(list, held.wanted, held.wantedColumn)) held.wanted = null;
  } else if (held.isInside && isLost) focusRow(list, stop, column, true);
}

/** The focus has come to something. Says where, if that is in a row of this list. */
export function enterList(
  held: ListKeysHeld<string>,
  list: HTMLElement | null,
  target: Element,
  hasColumns: boolean,
) {
  // What opens from a row, such as a menu, is React's child of it and stands elsewhere.
  if (!list?.contains(target)) return null;
  held.isInside = true;
  const place = placeOf(list, target, hasColumns);
  if (place) held.wanted = null;
  return place;
}

export function leaveList(
  held: ListKeysHeld<string>,
  list: HTMLElement | null,
  target: Element,
  next: EventTarget | null,
): void {
  if (!list?.contains(target) || (next && list.contains(next as Node))) return;
  // A window that is left keeps its focus for later.
  if (focusedIn(list) === target) return;
  held.isInside = false;
  held.wanted = null;
}

export const listRowProps = <Id extends string>(
  id: Id,
  isCurrent: boolean,
  column: string | null,
  isSelected: boolean,
  isBusy: boolean,
) => ({
  role: "row" as const,
  tabIndex: column === null ? ((isCurrent ? 0 : -1) as 0 | -1) : undefined,
  "aria-selected": isSelected,
  "aria-busy": isBusy || undefined,
  "data-list-row": id,
  "data-selected": isSelected ? ("" as const) : undefined,
  "data-current": isCurrent ? (column ?? "") : undefined,
});

export const listCellProps = (
  isStop: boolean,
  columns: readonly string[] | undefined,
  name: string,
) => ({
  role: "gridcell" as const,
  tabIndex: columns ? ((isStop ? 0 : -1) as 0 | -1) : undefined,
  "data-list-cell": name,
});

/** The choice with the row in it, or without it. Shift extends from this row afterwards. */
export function toggleChoice<Id extends string>(
  held: ListKeysHeld<Id>,
  chosen: readonly Id[],
  id: Id,
): readonly Id[] {
  const base = chosen.filter((each) => each !== id);
  held.anchor = { id, base };
  return base.length === chosen.length ? [...chosen, id] : base;
}

/** The choice from the row where it began to `to`, beside what was chosen then. */
export function extendChoice<Id extends string>(
  held: ListKeysHeld<Id>,
  ids: readonly Id[],
  chosen: readonly Id[],
  from: Id,
  to: Id,
): readonly Id[] {
  if (!held.anchor || !ids.includes(held.anchor.id)) held.anchor = { id: from, base: chosen };
  const { id, base } = held.anchor;
  const [start, end] = [ids.indexOf(id), ids.indexOf(to)].sort((a, b) => a - b) as [number, number];
  return [...new Set([...base, ...ids.slice(start, end + 1)])];
}
