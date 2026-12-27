"use client";

import { useMemo, useRef } from "react";
import { useControllableState } from "./use-controllable-state.js";
import { useStableCallback } from "./use-stable-callback.js";

export interface UseSelectionOptions<Id extends string | number> {
  /** The ids in view, in their order. Ranges and the box for all go by them. */
  ids: readonly Id[];
  /** The chosen ids, when you hold them. */
  value?: readonly Id[] | undefined;
  /** What is chosen at first. Default `[]`. */
  defaultValue?: readonly Id[] | undefined;
  /** Called with all chosen ids when they change. */
  onValueChange?: ((value: readonly Id[]) => void) | undefined;
  /** Which ids stay as they are, whatever is pressed. */
  isDisabled?: ((id: Id) => boolean) | undefined;
  /** The most that can be chosen. A range stops when that is reached. */
  max?: number | undefined;
}

/** What a `Checkbox` tells with a change. */
type Press = (checked: boolean, details: { event: Event }) => void;

export interface SelectionModel<Id extends string | number> {
  /** The chosen ids, in the order in which they were chosen, with those that aren't in view. */
  value: readonly Id[];
  /** How many are chosen, with those that aren't in view. */
  count: number;
  /** How many of the ids in view are chosen, without the disabled ones. */
  all: "none" | "some" | "every";
  /** Whether an id is chosen. */
  has: (id: Id) => boolean;
  /**
   * Chooses an id, or no longer. With `range`, all from the last one pressed to this one get the
   * state that this one gets.
   */
  toggle: (id: Id, options?: { range?: boolean | undefined }) => void;
  /** Chooses all in view, up to `max`, or none of them where no more can be chosen. */
  selectAll: () => void;
  /** Chooses nothing any more, in view or not. */
  clear: () => void;
  /** For the `Checkbox` of an id. A press with Shift chooses a range. */
  itemProps: (id: Id) => { checked: boolean; disabled: boolean; onCheckedChange: Press };
  /** For the `Checkbox` that stands for all in view. */
  allProps: { checked: boolean; indeterminate: boolean; onCheckedChange: () => void };
}

/**
 * Which rows or cards are chosen: one, all, or a stretch with Shift. It goes by id, so sorting doesn't
 * change what is chosen, and what a filter hides stays chosen.
 */
export function useSelection<Id extends string | number>({
  ids,
  value,
  defaultValue = [],
  onValueChange,
  isDisabled = () => false,
  max = Number.POSITIVE_INFINITY,
}: UseSelectionOptions<Id>): SelectionModel<Id> {
  const [chosen, setChosen] = useControllableState<readonly Id[]>({
    value,
    defaultValue,
    onValueChange,
  });
  const known = useMemo(() => new Set(chosen), [chosen]);
  /** The last one pressed, where a range begins. */
  const start = useRef<Id | null>(null);

  /** Leaves `last` as it is where nothing changes, so that nobody is told. */
  const change = (last: readonly Id[], some: readonly Id[], isOn: boolean): readonly Id[] => {
    const next = new Set(last);
    for (const id of some) {
      if (isDisabled(id)) continue;
      if (!isOn) next.delete(id);
      else if (next.size < max) next.add(id);
    }
    return next.size === last.length ? last : [...next];
  };

  const toggle = useStableCallback(
    (id: Id, { range = false }: { range?: boolean | undefined } = {}) => {
      const from = range && start.current !== null ? ids.indexOf(start.current) : -1;
      const to = ids.indexOf(id);
      start.current = id;
      let some: readonly Id[] = [id];
      // From where it began, so that it is the far end that `max` leaves out.
      if (from !== -1 && to !== -1) {
        some = from <= to ? ids.slice(from, to + 1) : ids.slice(to, from + 1).reverse();
      }
      setChosen((last) => change(last, some, !last.includes(id)));
    },
  );

  const selectAll = useStableCallback(() => {
    setChosen((last) => {
      const more = change(last, ids, true);
      // Nothing more can be chosen: all are, or `max` is reached.
      return more === last ? change(last, ids, false) : more;
    });
  });

  const clear = useStableCallback(() => {
    start.current = null;
    setChosen((last) => (last.length === 0 ? last : []));
  });

  const open = ids.filter((id) => !isDisabled(id));
  const isEvery = open.length > 0 && open.every((id) => known.has(id));
  const all = isEvery ? "every" : ids.some((id) => known.has(id)) ? "some" : "none";
  return {
    value: chosen,
    count: chosen.length,
    all,
    has: (id) => known.has(id),
    toggle,
    selectAll,
    clear,
    itemProps: (id) => ({
      checked: known.has(id),
      disabled: isDisabled(id),
      onCheckedChange: (_, { event }) =>
        toggle(id, { range: "shiftKey" in event && event.shiftKey === true }),
    }),
    allProps: {
      checked: all === "every",
      indeterminate: all === "some",
      onCheckedChange: selectAll,
    },
  };
}
