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

/** Only where it is another one: a browser looks at the element's styles again even for the same. */
function setTabIndex(cell: Element, index: string) {
  if (cell.getAttribute("tabindex") !== index) cell.setAttribute("tabindex", index);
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

/** The rows of this list that are drawn. */
const rowsOf = (list: Element) =>
  [...list.querySelectorAll<HTMLElement>(ROW)].filter((row) => rowOf(list, row) === row);

/** What takes the focus for a row: itself, or its cell in `name`, or its first where it lacks that one. */
function cellFor(row: HTMLElement, name: string | null): HTMLElement | undefined {
  if (name === null) return row;
  const cells = cellsOf(row);
  return cells.find((cell) => nameOf(cell) === name) ?? cells[0];
}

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
export function enterCell(list: Element | null, row: Element, cell: Element): boolean {
  if (!list) return false;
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
  const row = list && rowsOf(list).find((each) => idOf(each) === id);
  const cell = row && cellFor(row, name);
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
 * in it. `column` is `null` in a list without columns. While the current row isn't drawn it is the first
 * one that is, or Tab would pass the list by.
 */
export function arrange(list: Element | null, current: string | null, column: string | null): void {
  if (!list) return;
  const focused = focusedIn(list);
  const rows = rowsOf(list);
  const now = rows.find((row) => idOf(row) === current) ?? rows[0];
  const stop = now && cellFor(now, column);
  for (const row of rows) {
    for (const cell of column === null ? [row] : cellsOf(row)) {
      const controls = controlsOf(list, row, cell);
      if (cell !== stop) {
        controls.forEach(takeOut);
        setTabIndex(cell, "-1");
        continue;
      }
      // Back first: what was taken out isn't found.
      controls.forEach(putBack);
      const only = column === null ? undefined : onlyControl(cell);
      const isUsed = focused !== cell && cell.contains(focused);
      if (!only && !isUsed) controls.forEach(takeOut);
      setTabIndex(cell, only || isUsed ? "-1" : "0");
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
  /**
   * Whether the focus is in the list, or in something that was opened from a row, such as a menu. A row
   * that goes with it says no goodbye.
   */
  isInside: boolean;
  /** Whether the focus is in a field, or in another control that needs the keys. */
  isTyping: boolean;
  /** A field has gone while somebody typed in it. What they still type isn't meant for the next row. */
  isDeaf: boolean;
  /** A row that isn't drawn yet and gets the focus when it is. */
  wanted: Id | null;
  wantedColumn: string | null;
  /** Where Shift extends from, and what was chosen beside it. */
  anchor: { id: Id; base: readonly Id[] } | null;
  /** The choice as it was last seen or asked for. */
  chosen: readonly Id[];
  /** Actions that are running, by key and row. */
  running: Set<string>;
}

/** What a hook begins with. */
export const holdList = <Id extends string>(
  ids: readonly Id[],
  chosen: readonly Id[],
): ListKeysHeld<Id> => ({
  ids,
  isInside: false,
  isTyping: false,
  isDeaf: false,
  wanted: null,
  wantedColumn: null,
  anchor: null,
  chosen,
  running: new Set(),
});

/** Brings the focus to a row, at once or as soon as it is drawn. */
export function goToRow<Id extends string>(
  held: ListKeysHeld<Id>,
  list: HTMLElement | null,
  id: Id,
  name: string | null,
): void {
  held.isDeaf = false;
  held.wanted = focusRow(list, id, name) ? null : id;
  held.wantedColumn = name;
}

/**
 * After a draw, or when a row has come or gone by itself: makes another row current when the current
 * one has gone, leaves one Tab stop, and brings back a focus that has dropped on the page.
 */
export function settleList<Id extends string>(
  held: ListKeysHeld<Id>,
  list: HTMLElement | null,
  draw: {
    ids: readonly Id[];
    /** What was asked for, which may not be among the rows any more. */
    current: Id | null;
    column: string | null;
    setCurrent: (id: Id) => void;
    emptyFocus: { readonly current: HTMLElement | null } | undefined;
  },
  /** Whether the hook has drawn, so that `current` is the newest. */
  isDrawn: boolean,
): void {
  const { ids, current, column } = draw;
  const before = held.ids;
  held.ids = ids;
  const page = list?.ownerDocument ?? document;
  // A row that was moved or taken away has dropped the focus on the page.
  const focused = list?.isConnected ? focusedIn(list) : page.activeElement;
  // From a button that is switched off a browser takes the focus too, but only a moment later.
  const isLost =
    !focused ||
    focused === page.body ||
    (list?.contains(focused) === true && focused.matches(":disabled"));

  if (current !== null && !ids.includes(current) && before.includes(current)) {
    const next = successor(before, ids, current);
    // The next draw brings the focus there. Without any row it is kept, as they may come back.
    if (next !== null) {
      draw.setCurrent(next);
      return;
    }
  }
  if (ids.length === 0) {
    const target = draw.emptyFocus?.current;
    if (held.isInside && isLost && target) {
      focusInstead(target);
      held.isInside = false;
    }
    return;
  }
  if (!list) return;
  const stop = current !== null && ids.includes(current) ? current : (ids[0] as Id);
  // Asked first: a control that is taken out of the Tab order is no stop any more.
  const place = isDrawn && !isLost ? placeOf(list, focused, column !== null) : null;
  arrange(list, stop, column);
  if (held.wanted !== null) {
    if (focusRow(list, held.wanted, held.wantedColumn)) held.wanted = null;
    return;
  }
  if (!held.isInside) return;
  // Its owner has made another row current. Somebody in a field stays there.
  if (isLost || (place?.isStop && place.id !== stop)) {
    const wasTyping = isLost && held.isTyping;
    focusRow(list, stop, column, true);
    held.isDeaf = wasTyping;
  }
}

/** The focus has come to something. Says where, if that is in a row of this list. */
export function enterList(
  held: ListKeysHeld<string>,
  list: HTMLElement | null,
  target: Element,
  hasColumns: boolean,
) {
  held.isInside = true;
  held.isTyping = target.matches(NEEDS_KEYS);
  held.isDeaf = false;
  // What opens from a row, such as a menu, is React's child of it and stands elsewhere.
  if (!list?.contains(target)) return null;
  const place = placeOf(list, target, hasColumns);
  if (place) held.wanted = null;
  // A press beside the only control of a cell.
  if (place?.cell === target) focusRow(list, place.id, hasColumns ? nameOf(target) : null, true);
  return place;
}

/** The focus goes from something in the list. `true` if it leaves the list. */
export function leaveList(
  held: ListKeysHeld<string>,
  list: HTMLElement | null,
  target: Element,
  next: EventTarget | null,
): boolean {
  if (!list || (next && list.contains(next as Node))) return false;
  // A window that is left keeps its focus for later.
  if (focusedIn(list) === target) return false;
  held.isInside = false;
  held.wanted = null;
  return true;
}

export const listRowProps = <Id extends string>(
  id: Id,
  isCurrent: boolean,
  column: string | null,
  /** `undefined` where nothing can be chosen. */
  isSelected: boolean | undefined,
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

/**
 * Looks after each draw whether the choice was changed elsewhere, as by a checkbox in a row. Shift then
 * extends from the row that was added, and doesn't bring back what was taken out.
 */
export function followChoice<Id extends string>(held: ListKeysHeld<Id>, chosen: readonly Id[]) {
  if (held.chosen === chosen) return;
  const [before, now] = [new Set(held.chosen), new Set(chosen)];
  held.chosen = chosen;
  const added = chosen.filter((id) => !before.has(id));
  if (added.length === 0 && before.size === now.size) return;
  const [id] = added;
  if (id !== undefined) {
    const base = chosen.filter((each) => each !== id);
    held.anchor = added.length === 1 ? { id, base } : null;
  } else if (held.anchor) {
    const { id, base } = held.anchor;
    held.anchor = now.has(id) ? { id, base: base.filter((each) => now.has(each)) } : null;
  }
}

/** Notes the choice that is asked for. `false` if it is the one there is. */
export function askChoice<Id extends string>(
  held: ListKeysHeld<Id>,
  chosen: readonly Id[],
  next: readonly Id[],
): boolean {
  const has = new Set(chosen);
  if (next.length === has.size && next.every((id) => has.has(id))) return false;
  held.chosen = next;
  return true;
}

/** All rows or none, so that Shift has no row to extend from. */
export function newChoice<Id extends string>(held: ListKeysHeld<Id>, ids: readonly Id[]) {
  held.anchor = null;
  return ids;
}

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
