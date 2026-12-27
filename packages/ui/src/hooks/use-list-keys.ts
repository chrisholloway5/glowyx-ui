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
  askChoice,
  enterCell,
  enterList,
  extendChoice,
  followChoice,
  goToRow,
  holdList,
  leaveList,
  listCellProps,
  listRowProps,
  nameOf,
  newChoice,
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
  /** Whether rows can be chosen. Default `"multiple"`. */
  selectionMode?: "none" | "multiple" | undefined;
  /** The chosen rows, when you hold them. */
  selected?: readonly Id[] | undefined;
  /** The rows chosen to begin with. Default none. */
  defaultSelected?: readonly Id[] | undefined;
  /** Called when the choice changes. */
  onSelectedChange?: ((ids: Id[]) => void) | undefined;
  /** What one letter does. */
  actions?: readonly UseListKeysAction<Id>[] | undefined;
  /** Called when the promise of an action is refused. Default: it is written to the console. */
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
  "aria-multiselectable": true | undefined;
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
  "aria-selected": boolean | undefined;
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
  /**
   * Puts the focus on a row, such as the current one when somebody comes back to the list. It waits
   * until the row is drawn. Default the current row.
   */
  focus: (id?: Id) => void;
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
  const chooses = options.selectionMode !== "none";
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
  const picked = new Set(chooses ? chosen : []);
  const selected = ids.filter((id) => picked.has(id));
  const running = new Set(busy);

  const root = useRef<HTMLElement | null>(null);
  // Not a state to draw by: what is changed in it shows only in what the keys do next.
  const [held] = useState(() => holdList(ids, chosen));

  /** The column to focus, or `null` in a list of whole rows. */
  const across = columns ? column : null;
  const settle = useStableCallback((isDrawn: boolean) => {
    if (isDrawn) followChoice(held, chosen);
    const { emptyFocus } = options;
    const draw = { ids, current: held_, column: across, setCurrent, emptyFocus };
    settleList(held, root.current, draw, isDrawn);
  });

  const move = (id: Id, name = column) => {
    options.onReveal?.(id);
    setCurrent(id);
    setColumn(name);
    goToRow(held, root.current, id, columns ? name : null);
  };

  const choose = (next: readonly Id[]) => {
    if (chooses && askChoice(held, chosen, next)) setChosen(next);
  };

  const fail = useStableCallback((error: unknown, key: string, targets: Id[]) =>
    (options.onActionError ?? console.error)(error, key, targets),
  );

  const run = useStableCallback((event: globalThis.KeyboardEvent) => {
    const action = actions.find((each) => matchesHotkey(event, each.key));
    if (!action || current === null || (event.repeat && !action.repeat) || held.isDeaf) return;
    runOnce(action, picked.has(current) ? selected : [current], held.running, setBusy, fail);
  });

  useHotkey(letters && ids.length > 0 ? actions.map((action) => action.key) : null, run, {
    target: letters === "page" ? undefined : root,
    repeat: true,
  });

  useIsomorphicLayoutEffect(() => settle(true));

  // A row or a cell may draw by itself, and its controls come and go.
  const [list, setList] = useState<HTMLElement | null>(null);
  useIsomorphicLayoutEffect(() => {
    if (!list || typeof MutationObserver === "undefined") return;
    const observer = new MutationObserver(() => settle(false));
    observer.observe(list, { subtree: true, childList: true, attributeFilter: ["disabled"] });
    return () => observer.disconnect();
  }, [list, settle]);

  const stopOf = (target: EventTarget) => placeOf(root.current, target, across !== null);

  // On the way down, or a checkbox in the row would take the Space for itself.
  const onKeyDownCapture = useStableCallback((event: KeyboardEvent<HTMLElement>) =>
    holdShiftSpace(event, chooses ? stopOf(event.target) : null, (id: Id) =>
      choose(toggleChoice(held, chosen, id)),
    ),
  );
  // A button is pressed when Space comes up, in Firefox whatever was said when it went down.
  const onKeyUpCapture = useStableCallback((event: KeyboardEvent<HTMLElement>) =>
    holdShiftSpace(event, chooses ? stopOf(event.target) : null),
  );

  const onKeyDown = useStableCallback((event: KeyboardEvent<HTMLElement>) =>
    pressList(event, stopOf(event.target), {
      ids,
      columns,
      column,
      move,
      extend: (from, to) => choose(extendChoice(held, ids, chosen, from, to)),
      whole(next) {
        if (!chooses || next.length + selected.length === 0) return false;
        choose(newChoice(held, next));
        return true;
      },
      enter: (row, cell) => enterCell(root.current, row, cell),
      open: onOpen && ((id) => held.isDeaf || onOpen(id)),
    }),
  );

  const onFocus = useStableCallback((event: FocusEvent<HTMLElement>) => {
    const place = enterList(held, root.current, event.target, across !== null);
    if (!place) return;
    setCurrent(place.id as Id);
    if (columns && place.cell) setColumn(nameOf(place.cell));
  });

  const onBlur = useStableCallback((event: FocusEvent<HTMLElement>) => {
    if (leaveList(held, root.current, event.target, event.relatedTarget)) {
      arrange(root.current, current, across);
    }
  });

  const focus = useStableCallback((id: Id | null = current) => {
    if (id !== null) move(id);
  });

  const [ref] = useState(() => (element: HTMLElement | null) => {
    root.current = element;
    setList(element);
  });

  const help = listKeysHelp(
    columns?.length ?? 0,
    onOpen !== undefined,
    chooses,
    labels,
    letters ? actions : [],
  );

  return {
    listProps: {
      ref,
      role: "grid",
      "aria-label": label,
      "aria-multiselectable": chooses || undefined,
      "data-list-keys": "",
      onKeyDownCapture,
      onKeyUpCapture,
      onKeyDown,
      onFocus,
      onBlur,
    },
    rowProps: (id) =>
      listRowProps(
        id,
        id === current,
        across,
        chooses ? picked.has(id) : undefined,
        running.has(id),
      ),
    cellProps: (id, name) => listCellProps(id === current && name === column, columns, name),
    help,
    current,
    selected,
    focus,
  };
}
