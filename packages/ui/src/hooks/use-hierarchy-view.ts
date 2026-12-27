"use client";

import { type ReactNode, useEffect, useMemo, useRef, useState } from "react";
import { type HierarchyRecord, pathOf } from "../lib/hierarchy-data.js";
import { useAnnounce } from "./use-announce.js";
import { useControllableState } from "./use-controllable-state.js";
import { useStableCallback } from "./use-stable-callback.js";

export interface UseHierarchyViewOptions<T> {
  /** What `hierarchy` made of the data. The first record is the top. */
  records: readonly HierarchyRecord<T>[];
  /** Whether people can open branches and go back up. Without it the chart shows the branch it was given. Default false. */
  drill?: boolean | undefined;
  /** The id of the open branch, when the caller holds it, and null for the top. */
  rootId?: string | null | undefined;
  defaultRootId?: string | null | undefined;
  /** Called when somebody opens a branch or goes up, with null for the top. Not when the data loses the open branch. */
  onRootIdChange?: ((rootId: string | null) => void) | undefined;
  /** What a screen reader says once another branch is open, such as "Europe, 12 parts, 4,200". */
  textOf: (view: HierarchyRecord<T>) => string;
  /**
   * Called after another branch has opened, with the id of the record the reader should stand on: the largest child on the
   * way in, and the branch they come from on the way out. Give it to the chart's cursor: `(id) => cursor.goTo(id)`. The
   * marks have to be made from this hook's `view`, so the cursor comes after it, which is fine: it isn't called before.
   */
  onLand?: ((id: string) => void) | undefined;
}

export interface HierarchyView<T> {
  /** The open branch: what the chart lays out. */
  view: HierarchyRecord<T>;
  /** The way from the top to it, both included, for the breadcrumbs. */
  path: readonly HierarchyRecord<T>[];
  /** Whether a mark with this id opens. False for a leaf, for merged marks, and for the branch that is open. */
  canOpen: (id: string) => boolean;
  /** Opens a branch, also one further up. Does nothing with an id that can't be opened. The function never changes. */
  open: (id: string) => void;
  /** Goes to the branch around the open one, and does nothing at the top. The function never changes. */
  up: () => void;
  /** Says each change to screen readers. Render it once, always, inside the chart's own root. */
  region: ReactNode;
}

/** The child that a reader meets first: the largest, also where the data keeps an order of its own. */
function largestChild<T>(view: HierarchyRecord<T>): HierarchyRecord<T> | undefined {
  let best: HierarchyRecord<T> | undefined;
  for (const child of view.children) {
    if (child.value > (best?.value ?? 0)) best = child;
  }
  return best;
}

const idsTo = (view: HierarchyRecord<unknown>) => pathOf(view).map(({ id }) => id);

const sameIds = (a: readonly string[], b: readonly string[]) =>
  a.length === b.length && a.every((id, i) => id === b[i]);

/**
 * The open branch of a tree chart, and the way in and out.
 *
 * When the open branch leaves the data, the nearest one around it that is still there shows. What was asked for is kept, so
 * a refresh that is empty for a moment doesn't take the reader back to the top.
 */
export function useHierarchyView<T>({
  records,
  drill = false,
  rootId: given,
  defaultRootId = null,
  onRootIdChange,
  textOf,
  onLand,
}: UseHierarchyViewOptions<T>): HierarchyView<T> {
  const [rootId, setRootId] = useControllableState<string | null>({
    value: given,
    defaultValue: defaultRootId,
    onValueChange: onRootIdChange,
    name: "rootId",
  });
  const byId = useMemo(() => new Map(records.map((record) => [record.id, record])), [records]);
  const top = records[0] as HierarchyRecord<T>;

  const wanted = rootId === null ? top : byId.get(rootId);
  /** The way to the branch that was asked for, from when it was last there. */
  // Right from the start: React 18 draws a server's page anew when a state is set while it takes it over.
  const [known, setKnown] = useState<readonly string[]>(() => (wanted ? idsTo(wanted) : []));
  let view = wanted ?? top;
  if (!wanted && known[known.length - 1] === rootId) {
    for (let i = known.length - 1; i >= 0; i--) {
      const around = byId.get(known[i] as string);
      if (!around) continue;
      view = around;
      break;
    }
  }
  const path = useMemo(() => pathOf(view), [view]);
  const ids = path.map(({ id }) => id);
  if (wanted && !sameIds(ids, known)) setKnown(ids);

  const canOpen = (id: string): boolean => {
    const record = byId.get(id);
    return drill && record !== undefined && record !== view && largestChild(record) !== undefined;
  };
  const go = (record: HierarchyRecord<T>) => setRootId(record === top ? null : record.id);
  const open = useStableCallback((id: string) => {
    const record = byId.get(id);
    if (record && canOpen(id)) go(record);
  });
  const up = useStableCallback(() => {
    if (drill && view.parent) go(view.parent);
  });

  const { announce, region } = useAnnounce();
  /** The way to the branch that was open before. */
  const last = useRef(ids);
  // Not in a layout effect: the cursor learns of the new marks in one, and has to know them before it is sent to one.
  useEffect(() => {
    const before = last.current;
    last.current = ids;
    if (before[before.length - 1] === view.id) return;
    const left = before[before.indexOf(view.id) + 1];
    const back = before.includes(view.id) && view.children.find(({ id }) => id === left);
    const land = back || largestChild(view);
    if (land) onLand?.(land.id);
    announce(textOf(view));
  });

  return { view, path, canOpen, open, up, region };
}
