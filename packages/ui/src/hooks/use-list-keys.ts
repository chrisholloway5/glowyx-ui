"use client";

import {
  type FocusEvent,
  type KeyboardEvent,
  type RefCallback,
  type RefObject,
  useRef,
  useState,
} from "react";
import { matchesHotkey } from "../lib/hotkey.js";
import {
  arrange,
  enterCell,
  enterList,
  extendChoice,
  focusRow,
  type ListKeysHeld,
  leaveList,
  listCellProps,
  listRowProps,
  nameOf,
  placeOf,
  settleList,
  toggleChoice,
} from "../lib/list-keys-focus.js";
import {
  holdShiftSpace,
  type ListKeysHelp,
  type ListKeysLabels,
  listKeysHelp,
  pressList,
  runOnce,
} from "../lib/list-keys-press.js";
import { useControllableState } from "./use-controllable-state.js";
import { useHotkey } from "./use-hotkey.js";
import { useIsomorphicLayoutEffect } from "./use-isomorphic-layout-effect.js";
import { useStableCallback } from "./use-stable-callback.js";

export interface UseListKeysAction<Id extends string = string> {
  /** One letter or sign, as `useHotkey` writes it, such as `"e"` or `"#"`. */
  key: string;
  /** What it does, for the list of shortcuts. */
  label: string;
  /** Gets the chosen rows if the current one is among them, else the current one. */
  // biome-ignore lint/suspicious/noConfusingVoidType: an action may answer with nothing.
  run: (ids: Id[]) => void | Promise<unknown>;
  /** Runs again while the key is held. Default `false`. */
  repeat?: boolean | undefined;
}

export interface UseListKeysOptions<Id extends string = string> {
  /** The rows that are loaded, in the order they are shown. */
  ids: readonly Id[];
  /** The names of the cells of a row. Without it the row itself takes the focus. */
  columns?: readonly string[] | undefined;
  /** The name of the list for screen readers. */
  label: string;
  /** The row the keys act on, when you hold it, or `null`. */
  current?: Id | null | undefined;
  /** The row to begin with. Default `null`, which is the first one. */
  defaultCurrent?: Id | null | undefined;
  /** Called when another row becomes current. */
  onCurrentChange?: ((id: Id) => void) | undefined;
  /** Called by Enter on the current row. */
  onOpen?: ((id: Id) => void) | undefined;
  /** The chosen rows, when you hold them. */
  selected?: readonly Id[] | undefined;
  /** The rows chosen to begin with. Default none. */
  defaultSelected?: readonly Id[] | undefined;
  /** Called when the choice changes. */
  onSelectedChange?: ((ids: Id[]) => void) | undefined;
  /** What one letter does. */
  actions?: readonly UseListKeysAction<Id>[] | undefined;
  /** Called when the promise of an action is refused. Default: written to the console. */
  onActionError?: ((error: unknown, key: string, ids: Id[]) => void) | undefined;
  /**
   * Where the letters of `actions` are heard: while the focus is in the list, anywhere on the page, or
   * nowhere. Default `"focus"`.
   */
  letters?: "focus" | "page" | false | undefined;
  /** Called before the focus goes to a row, to bring one in that isn't drawn. */
  onReveal?: ((id: Id) => void) | undefined;
  /** Gets the focus when the last row goes, such as the heading of the list. */
  emptyFocus?: RefObject<HTMLElement | null> | undefined;
  /** Other words for the list of shortcuts. Default English. */
  labels?: Partial<ListKeysLabels> | undefined;
}

export type UseListKeysLabels = ListKeysLabels;

/** For the element that holds all rows. */
export interface UseListKeysListProps {
  ref: RefCallback<HTMLElement>;
  role: "grid";
  "aria-label": string;
  "aria-multiselectable": true;
  "data-list-keys": "";
  onKeyDownCapture: (event: KeyboardEvent<HTMLElement>) => void;
  onKeyUpCapture: (event: KeyboardEvent<HTMLElement>) => void;
  onKeyDown: (event: KeyboardEvent<HTMLElement>) => void;
  onFocus: (event: FocusEvent<HTMLElement>) => void;
  onBlur: (event: FocusEvent<HTMLElement>) => void;
}

/** For a row. Plain values only, so a memoised row is drawn again only when it changes. */
export interface UseListKeysRowProps {
  role: "row";
  tabIndex: 0 | -1 | undefined;
  "aria-selected": boolean;
  "aria-busy": true | undefined;
  "data-list-row": string;
  "data-selected": "" | undefined;
  /** On the current row: the column that has the focus, or nothing. */
  "data-current": string | undefined;
}

export interface UseListKeysCellProps {
  role: "gridcell";
  tabIndex: 0 | -1 | undefined;
  "data-list-cell": string;
}

export interface UseListKeysReturn<Id extends string = string> {
  listProps: UseListKeysListProps;
  rowProps: (id: Id) => UseListKeysRowProps;
  cellProps: (id: Id, column: string) => UseListKeysCellProps;
  /** The keys that do something, as `ShortcutsHelp` takes them. */
  help: ListKeysHelp[];
  /** The row the keys act on. `null` without rows. */
  current: Id | null;
  /** The chosen rows among those loaded, in their order. */
  selected: Id[];
}

/**
 * Keys for a list of rows, as in a mail program: arrows to move, Enter to open, Shift+Space to choose
 * and one letter for an action. The rows make a grid with one Tab stop. It draws nothing and knows
 * nothing of what stands in a row.
 */
export function useListKeys<Id extends string = string>(
  options: UseListKeysOptions<Id>,
): UseListKeysReturn<Id> {
  const { ids, columns, label, actions = [], letters = "focus", onOpen, labels } = options;
  const [held_, setCurrent] = useControllableState<Id | null>({
    value: options.current,
    defaultValue: options.defaultCurrent ?? null,
    onValueChange: (id) => {
      if (id !== null) options.onCurrentChange?.(id);
    },
    name: "current",
  });
  const [chosen, setChosen] = useControllableState<readonly Id[]>({
    value: options.selected,
    defaultValue: options.defaultSelected ?? [],
    onValueChange: (next) => options.onSelectedChange?.([...next]),
    name: "selected",
  });
  const [ownColumn, setColumn] = useState(columns?.[0] ?? "");
  const [busy, setBusy] = useState<readonly string[]>([]);

  const current = held_ !== null && ids.includes(held_) ? held_ : (ids[0] ?? null);
  const column = columns?.includes(ownColumn) ? ownColumn : (columns?.[0] ?? "");
  const picked = new Set(chosen);
  const selected = ids.filter((id) => picked.has(id));
  const running = new Set(busy);

  const root = useRef<HTMLElement | null>(null);
  const held = useRef<ListKeysHeld<Id>>({
    ids,
    isInside: false,
    wanted: null,
    wantedColumn: null,
    anchor: null,
    running: new Set(),
  });

  /** The column to focus, or `null` in a list of whole rows. */
  const across = (name: string) => (columns ? name : null);
  const settle = useStableCallback(() => {
    if (root.current) arrange(root.current, current, across(column));
  });

  const move = (id: Id, name = column) => {
    options.onReveal?.(id);
    setCurrent(id);
    setColumn(name);
    held.current.wanted = null;
    if (!focusRow(root.current, id, across(name))) {
      held.current.wanted = id;
      held.current.wantedColumn = across(name);
    }
  };

  const choose = (next: readonly Id[]) => {
    const same = next.length === chosen.length && next.every((id) => picked.has(id));
    if (!same) setChosen(next);
  };

  const extend = (from: Id, to: Id) => {
    choose(extendChoice(held.current, ids, chosen, from, to));
  };

  const run = useStableCallback((event: globalThis.KeyboardEvent) => {
    const action = actions.find((each) => matchesHotkey(event, each.key));
    if (!action || current === null || (event.repeat && !action.repeat)) return;
    const targets = picked.has(current) ? selected : [current];
    runOnce(action, targets, held.current.running, setBusy, options.onActionError);
  });

  useHotkey(letters && ids.length > 0 ? actions.map((action) => action.key) : null, run, {
    target: letters === "page" ? undefined : root,
    repeat: true,
  });

  useIsomorphicLayoutEffect(() => {
    settleList(held.current, root.current, {
      ids,
      current: held_,
      column: across(column),
      setCurrent,
      emptyFocus: options.emptyFocus,
      arrange: settle,
    });
  });

  // A row or a cell that draws by itself brings controls of its own.
  const [list, setList] = useState<HTMLElement | null>(null);
  useIsomorphicLayoutEffect(() => {
    if (!list || typeof MutationObserver === "undefined") return;
    const observer = new MutationObserver(() => {
      settle();
      observer.takeRecords();
    });
    observer.observe(list, { subtree: true, childList: true });
    return () => observer.disconnect();
  }, [list, settle]);

  const stopOf = (target: EventTarget) => placeOf(root.current, target, Boolean(columns));

  const toggle = (id: Id) => choose(toggleChoice(held.current, chosen, id));

  // On the way down, or a checkbox in the row would take the Space for itself.
  const onKeyDownCapture = useStableCallback((event: KeyboardEvent<HTMLElement>) =>
    holdShiftSpace(event, stopOf(event.target), toggle),
  );
  // A button is pressed when Space comes up, in Firefox whatever was said when it went down.
  const onKeyUpCapture = useStableCallback((event: KeyboardEvent<HTMLElement>) =>
    holdShiftSpace(event, stopOf(event.target)),
  );

  const onKeyDown = useStableCallback((event: KeyboardEvent<HTMLElement>) =>
    pressList(event, stopOf(event.target), {
      ids,
      columns,
      column,
      move,
      extend,
      all: () => choose(ids),
      clear() {
        if (selected.length === 0) return false;
        held.current.anchor = null;
        choose([]);
        return true;
      },
      enter: (row, cell) => root.current !== null && enterCell(root.current, row, cell),
      open: onOpen,
    }),
  );

  const onFocus = useStableCallback((event: FocusEvent<HTMLElement>) => {
    const place = enterList(held.current, root.current, event.target, Boolean(columns));
    if (!place) return;
    setCurrent(place.id as Id);
    if (columns && place.cell) setColumn(nameOf(place.cell));
  });

  const onBlur = useStableCallback((event: FocusEvent<HTMLElement>) =>
    leaveList(held.current, root.current, event.target, event.relatedTarget),
  );

  const [ref] = useState(() => (element: HTMLElement | null) => {
    root.current = element;
    setList(element);
  });

  const help = listKeysHelp(
    columns?.length ?? 0,
    onOpen !== undefined,
    labels,
    letters ? actions : [],
  );

  return {
    listProps: {
      ref,
      role: "grid",
      "aria-label": label,
      "aria-multiselectable": true,
      "data-list-keys": "",
      onKeyDownCapture,
      onKeyUpCapture,
      onKeyDown,
      onFocus,
      onBlur,
    },
    rowProps: (id) =>
      listRowProps(id, id === current, across(column), picked.has(id), running.has(id)),
    cellProps: (id, name) => listCellProps(id === current && name === column, columns, name),
    help,
    current,
    selected,
  };
}
