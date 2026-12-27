"use client";

import { useCallback, useMemo, useRef } from "react";
import { useControllableState } from "./use-controllable-state.js";

/** What the event of a checkbox carries that the hook reads: whether Shift was held. */
export interface SelectionEvent {
  shiftKey: boolean;
}

/** The props `itemProps` gives, to spread on a `Checkbox` of one row or card. */
export interface SelectionItemProps {
  checked: boolean;
  disabled: boolean;
  onCheckedChange: (checked: boolean | "indeterminate", event: SelectionEvent) => void;
}

/** The props `allProps` gives, to spread on the `Checkbox` in the header of the list. */
export interface SelectionAllProps {
  checked: boolean;
  indeterminate: boolean;
  onCheckedChange: (checked: boolean | "indeterminate", event: SelectionEvent) => void;
}

/** What `useSelection` returns: the chosen ids and the ways to change them. */
export interface SelectionModel<Id extends string | number> {
  /** The chosen ids, in the order they were chosen. Ids that left `ids` stay here. */
  value: Id[];
  /** How many are chosen, the ones out of view too. */
  count: number;
  /** What the header box says about the ids in view: none, some or every one of them. */
  all: "none" | "some" | "every";
  /** Whether one id is chosen, quickly, however long the list is. */
  has: (id: Id) => boolean;
  /**
   * Chooses or unchooses one id. With `range`, and after a press on another id, it gives every id
   * from there to this one the state this one gets, in the order of `ids` now on screen.
   */
  toggle: (id: Id, options?: { range?: boolean | undefined }) => void;
  /** Adds every id in view that can be chosen; pressing it again takes those away. */
  selectAll: () => void;
  /** Unchooses everything, the ids out of view too. */
  clear: () => void;
  /** The props for the `Checkbox` of one row or card. Shift is read from the event. */
  itemProps: (id: Id) => SelectionItemProps;
  /** The props for the `Checkbox` in the header: it chooses or unchooses what is in view. */
  allProps: SelectionAllProps;
}

/** The options of `useSelection`. */
export interface UseSelectionOptions<Id extends string | number> {
  /** The ids in view, in their order. Ranges and the header go by this order. */
  ids: readonly Id[];
  /** The chosen ids, when the owner holds them. `undefined` leaves it to the hook. */
  value?: Id[] | undefined;
  /** What the selection begins with when the hook holds it. Default `[]`. */
  defaultValue?: Id[] | undefined;
  /** Called after the selection changes, with the new list of chosen ids. */
  onValueChange?: ((value: Id[]) => void) | undefined;
  /** Says which ids can't be chosen. Disabled ids are skipped by ranges and by all. */
  isDisabled?: ((id: Id) => boolean) | undefined;
  /** The most that may be chosen at once. A range stops when it is full, and the rest is refused. */
  max?: number | undefined;
}

/**
 * Which rows or cards are chosen: one, all, or a stretch with Shift. Selection goes by id, so it
 * survives sorting and filtering: an id that a filter hides stays chosen, and `count` tells the
 * whole while `all` speaks of the ids in view only.
 *
 * `itemProps` and `allProps` go on checkboxes; for cards, call `toggle` yourself. Every function
 * keeps its identity, and the hook touches nothing of the browser, so it works on a server too.
 */
export function useSelection<Id extends string | number>(
  options: UseSelectionOptions<Id>,
): SelectionModel<Id> {
  const { ids, value, defaultValue, onValueChange, isDisabled, max } = options;
  const [chosen, setChosen] = useControllableState<Id[]>({
    value,
    defaultValue: defaultValue ?? [],
    onValueChange,
    name: "value",
  });

  // The newest ids and options, so that the functions below keep their identity and still read
  // what is on screen now. Written while rendering, and read in events.
  const latest = useRef({ ids, isDisabled, max });
  latest.current = { ids, isDisabled, max };

  // One set of the chosen ids, so that looking one up is quick with ten thousand ids.
  const chosenSet = useMemo(() => new Set(chosen), [chosen]);
  const chosenNow = useRef(chosenSet);
  chosenNow.current = chosenSet;

  // The last id pressed, for a range with Shift. It is forgotten when it leaves the ids in view.
  const anchor = useRef<Id | null>(null);

  const has = useCallback((id: Id) => chosenNow.current.has(id), []);

  const toggle = useCallback(
    (id: Id, toggleOptions?: { range?: boolean | undefined }) => {
      const from = anchor.current;
      anchor.current = id;
      setChosen((last) => {
        const set = new Set(last);
        const on = !set.has(id);
        const { ids: list, isDisabled: off, max: top } = latest.current;
        // A disabled id is never chosen, not even by a direct call.
        if (on && off?.(id)) return last;
        let targets: readonly Id[] = [id];
        if (toggleOptions?.range && from !== null && from !== id) {
          const start = list.indexOf(from);
          const end = list.indexOf(id);
          // A start that left the list is forgotten: the range is then this id alone.
          if (start !== -1 && end !== -1) {
            targets = start <= end ? list.slice(start, end + 1) : list.slice(end, start + 1);
          }
        }
        if (on) {
          const room = top === undefined ? Number.POSITIVE_INFINITY : top - set.size;
          let added = 0;
          for (const target of targets) {
            if (off?.(target)) continue;
            if (added >= room) break;
            if (!set.has(target)) {
              set.add(target);
              added += 1;
            }
          }
        } else {
          for (const target of targets) set.delete(target);
        }
        return [...set];
      });
    },
    [setChosen],
  );

  const selectAll = useCallback(() => {
    setChosen((last) => {
      const set = new Set(last);
      const { ids: list, isDisabled: off, max: top } = latest.current;
      const pickable = list.filter((id) => !off?.(id));
      if (pickable.length > 0 && pickable.every((id) => set.has(id))) {
        for (const id of pickable) set.delete(id);
        return [...set];
      }
      const room = top === undefined ? Number.POSITIVE_INFINITY : top - set.size;
      let added = 0;
      for (const id of pickable) {
        if (added >= room) break;
        if (!set.has(id)) {
          set.add(id);
          added += 1;
        }
      }
      return [...set];
    });
  }, [setChosen]);

  const clear = useCallback(() => {
    anchor.current = null;
    setChosen((last) => (last.length === 0 ? last : []));
  }, [setChosen]);

  const itemProps = useCallback(
    (id: Id): SelectionItemProps => ({
      checked: chosenNow.current.has(id),
      disabled: latest.current.isDisabled?.(id) ?? false,
      onCheckedChange: (_checked, event) => {
        toggle(id, { range: event.shiftKey });
      },
    }),
    [toggle],
  );

  const visible = useMemo(() => {
    let seen = 0;
    for (const id of ids) if (chosenSet.has(id)) seen += 1;
    return seen;
  }, [ids, chosenSet]);

  const all: SelectionModel<Id>["all"] =
    ids.length === 0 || visible === 0 ? "none" : visible === ids.length ? "every" : "some";

  const allProps = useMemo<SelectionAllProps>(
    () => ({
      checked: all === "every",
      indeterminate: all === "some",
      onCheckedChange: () => {
        selectAll();
      },
    }),
    [all, selectAll],
  );

  return { value: chosen, count: chosen.length, all, has, toggle, selectAll, clear, itemProps, allProps };
}
