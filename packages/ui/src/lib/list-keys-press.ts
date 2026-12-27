import { letterOf } from "./key-letter.js";

/**
 * The keys of useListKeys, the list of them and the run of an action. It holds nothing: what a press
 * changes, it asks of the hook. Kept free of "use client".
 */

/** The words of the list of shortcuts. */
export interface ListKeysLabels {
  /** Default `"Next or previous row"`. */
  move: string;
  /** Default `"Along the row"`. */
  along: string;
  /** Default `"First or last column"`, or `"First or last row"` without columns. */
  ends: string;
  /** Default `"First or last row"`. */
  firstLast: string;
  /** Default `"Ten rows up or down"`. */
  page: string;
  /** Default `"Open"`. */
  open: string;
  /** Default `"Choose the row"`. */
  choose: string;
  /** Default `"Choose several rows"`. */
  extend: string;
  /** Default `"Choose all rows"`. */
  all: string;
  /** Default `"Clear the choice"`. */
  clear: string;
  /** Default `"Into the cell"`. */
  into: string;
}

export interface ListKeysHelp {
  keys: string | readonly string[];
  label: string;
}

/** What a press asks for. */
export type ListKeysAsk =
  /** Go to the row `at` and the column `column`, both held within the list. */
  | { to: "place"; at: number; column: number; extend: boolean }
  | { to: "all" | "clear" | "enter" | "open" };

export interface ListKeysAt {
  row: number;
  rows: number;
  /** `-1` without columns. */
  column: number;
  columns: number;
  rtl: boolean;
}

const PAGE = 10;

export function readListKey(
  {
    key,
    code,
    shiftKey,
    ctrlKey,
    metaKey,
    altKey,
  }: {
    key: string;
    code: string;
    shiftKey: boolean;
    ctrlKey: boolean;
    metaKey: boolean;
    altKey: boolean;
  },
  { row, rows, column, columns, rtl }: ListKeysAt,
): ListKeysAsk | null {
  if (altKey) return null;
  const to = (at: number, across = column, extend = false): ListKeysAsk => ({
    to: "place",
    at: Math.max(0, Math.min(at, rows - 1)),
    column: Math.max(0, Math.min(across, columns - 1)),
    extend,
  });
  if (ctrlKey || metaKey) {
    if (shiftKey) return null;
    if (key === "Home") return to(0);
    if (key === "End") return to(rows - 1);
    return letterOf({ key, code }) === "a" ? { to: "all" } : null;
  }
  if (key === "ArrowUp") return to(row - 1, column, shiftKey);
  if (key === "ArrowDown") return to(row + 1, column, shiftKey);
  if (shiftKey) return null;
  if (key === "PageUp") return to(row - PAGE);
  if (key === "PageDown") return to(row + PAGE);
  const isEnd = key === "End";
  if (isEnd || key === "Home") {
    if (columns > 0) return to(row, isEnd ? columns - 1 : 0);
    return to(isEnd ? rows - 1 : 0);
  }
  if ((key === "ArrowLeft" || key === "ArrowRight") && columns > 0) {
    return to(row, column + ((key === "ArrowRight") !== rtl ? 1 : -1));
  }
  if (key === "Escape") return { to: "clear" };
  if (key === "F2") return { to: "enter" };
  return key === "Enter" ? { to: "open" } : null;
}

const words: Omit<ListKeysLabels, "ends"> = {
  move: "Next or previous row",
  along: "Along the row",
  firstLast: "First or last row",
  page: "Ten rows up or down",
  open: "Open",
  choose: "Choose the row",
  extend: "Choose several rows",
  all: "Choose all rows",
  clear: "Clear the choice",
  into: "Into the cell",
};

export function listKeysHelp(
  columns: number,
  opens: boolean,
  chooses: boolean,
  labels: Partial<ListKeysLabels> | undefined,
  actions: readonly { key: string; label: string }[] = [],
): ListKeysHelp[] {
  const say = { ...words, ends: columns ? "First or last column" : words.firstLast, ...labels };
  return [
    { keys: ["up", "down"], label: say.move },
    ...(columns > 1 ? [{ keys: ["left", "right"], label: say.along }] : []),
    { keys: ["home", "end"], label: say.ends },
    ...(columns ? [{ keys: ["mod+home", "mod+end"], label: say.firstLast }] : []),
    { keys: ["pageup", "pagedown"], label: say.page },
    ...(opens ? [{ keys: "enter", label: say.open }] : []),
    ...(columns ? [{ keys: "f2", label: say.into }] : []),
    ...(chooses
      ? [
          { keys: "shift+space", label: say.choose },
          { keys: ["shift+up", "shift+down"], label: say.extend },
          { keys: "mod+a", label: say.all },
          { keys: "escape", label: say.clear },
        ]
      : []),
    ...actions.map(({ key, label }) => ({ keys: key, label })),
  ];
}

/** Where a press is, as `placeOf` says. */
export interface ListKeysStop {
  row: HTMLElement;
  id: string;
  cell: HTMLElement | undefined;
  /** Whether the keys there are the list's, and not those of a field. */
  isStop: boolean;
}

interface Press {
  key: string;
  code: string;
  shiftKey: boolean;
  ctrlKey: boolean;
  metaKey: boolean;
  altKey: boolean;
  repeat: boolean;
  target: EventTarget;
  defaultPrevented: boolean;
  nativeEvent: { isComposing: boolean };
  preventDefault: () => void;
  stopPropagation: () => void;
}

function done(event: Press) {
  event.preventDefault();
  event.stopPropagation();
}

/** Keeps Shift+Space from what has the focus, and chooses the row when `toggle` is given. */
export function holdShiftSpace<Id extends string>(
  event: Press,
  stop: ListKeysStop | null,
  toggle?: (id: Id) => void,
): void {
  const { key, shiftKey, ctrlKey, metaKey, altKey } = event;
  if (key !== " " || !shiftKey || ctrlKey || metaKey || altKey) return;
  if (!stop?.isStop || event.nativeEvent.isComposing) return;
  done(event);
  if (!event.repeat) toggle?.(stop.id as Id);
}

export interface ListKeysActs<Id extends string> {
  ids: readonly Id[];
  columns: readonly string[] | undefined;
  /** Without a column it stays in the one it is in. */
  move: (id: Id, column: string | undefined) => void;
  extend: (from: Id, to: Id) => void;
  /** Chooses these, all or none. `false` if that changes nothing, and the press goes on. */
  whole: (ids: readonly Id[]) => boolean;
  /** `false` if the cell has nothing to go into. */
  enter: (row: HTMLElement, cell: HTMLElement) => boolean;
  open: ((id: Id) => void) | undefined;
}

/** What Enter presses by itself. */
const PRESSED = "a[href],button,summary,[role=button],[role=link]";

export function pressList<Id extends string>(
  event: Press,
  stop: ListKeysStop | null,
  acts: ListKeysActs<Id>,
): void {
  if (!stop || event.defaultPrevented || event.nativeEvent.isComposing) return;
  const { row, cell, isStop } = stop;
  const target = event.target as HTMLElement;
  const id = stop.id as Id;
  // In a field, or among several controls, the keys are theirs.
  if (!isStop) {
    if (event.key === "Escape" && cell && target !== cell) {
      done(event);
      cell.focus();
    }
    return;
  }
  const { ids, columns } = acts;
  const ask = readListKey(event, {
    row: ids.indexOf(id),
    rows: ids.length,
    column: columns ? columns.indexOf(cell?.getAttribute("data-list-cell") ?? "") : -1,
    columns: columns?.length ?? 0,
    rtl: getComputedStyle(row).direction === "rtl",
  });
  if (!ask) return;
  if (ask.to === "place") {
    done(event);
    const found = ids[ask.at] as Id;
    if (ask.extend) acts.extend(id, found);
    acts.move(found, columns?.[ask.column]);
  } else if (ask.to === "all" || ask.to === "clear") {
    if (acts.whole(ask.to === "all" ? ids : [])) done(event);
  } else if (ask.to === "enter" || (!acts.open && target === cell)) {
    if (cell && acts.enter(row, cell)) done(event);
  } else if (acts.open && !target.matches(PRESSED)) {
    done(event);
    if (!event.repeat) acts.open(id);
  }
}

/**
 * Runs an action on the rows it isn't running on already. While its promise is out they are busy, so a
 * second press counts for nothing.
 */
export function runOnce<Id extends string>(
  action: { key: string; run: (ids: Id[]) => unknown },
  ids: readonly Id[],
  running: Set<string>,
  setBusy: (change: (before: readonly string[]) => readonly string[]) => void,
  onError: (error: unknown, key: string, ids: Id[]) => void,
): void {
  const mark = (id: Id) => `${action.key}\n${id}`;
  const targets = ids.filter((id) => !running.has(mark(id)));
  if (targets.length === 0) return;
  const result = action.run(targets) as PromiseLike<unknown> | undefined;
  if (typeof result?.then !== "function") return;
  for (const id of targets) running.add(mark(id));
  setBusy((before) => [...before, ...targets]);
  const finish = () => {
    for (const id of targets) running.delete(mark(id));
    setBusy((before) => {
      const after = [...before];
      for (const id of targets) after.splice(after.indexOf(id), 1);
      return after;
    });
  };
  result.then(finish, (error: unknown) => {
    finish();
    onError(error, action.key, targets);
  });
}
