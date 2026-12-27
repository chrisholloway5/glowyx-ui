"use client";

import { useMemo, useRef, useState } from "react";
import {
  type DataGridHandle,
  type GridChange,
  type GridFeature,
  type GridPlace,
  isSameValue,
} from "../lib/data-grid-store.js";
import { letterOf } from "../lib/key-letter.js";
import { useStableCallback } from "./use-stable-callback.js";

/** The words of a grid's history. Numbers come as text, written for the reader's language. */
export interface GridHistoryLabels {
  /** Said aloud after a step back: "Undone, 12 cells". `skipped` have been changed by somebody else since. */
  undone: (count: string, skipped: string | undefined) => string;
  /** The same after a step forward. */
  redone: (count: string, skipped: string | undefined) => string;
  /** Said aloud when there is no step back. Default "Nothing to undo". */
  nothingToUndo: string;
  /** Default "Nothing to redo". */
  nothingToRedo: string;
}

export interface UseGridHistoryOptions {
  /** The most steps that are kept. The oldest go first. Default `100`. */
  limit?: number | undefined;
  /** The words, for another language. */
  labels?: Partial<GridHistoryLabels> | undefined;
  /** For the numbers in them. Default: the reader's own. */
  locale?: Intl.LocalesArgument | undefined;
}

/** A feature for `DataGrid`, and what buttons need. */
export interface GridHistory<Row> extends GridFeature<Row> {
  /** Takes the last step back, and goes to its first cell. */
  undo: () => void;
  /** Takes it forward again. */
  redo: () => void;
  canUndo: boolean;
  canRedo: boolean;
  /** Forgets all steps, such as after loading other rows. */
  clear: () => void;
}

const cells = (word: string) => (count: string, skipped: string | undefined) =>
  `${word}, ${count} ${count === "1" ? "cell" : "cells"}${skipped ? `. ${skipped} changed since` : ""}`;

const defaultLabels: GridHistoryLabels = {
  undone: cells("Undone"),
  redone: cells("Redone"),
  nothingToUndo: "Nothing to undo",
  nothingToRedo: "Nothing to redo",
};

type Step = GridChange[];
type Way = "undo" | "redo";
const other = (way: Way): Way => (way === "undo" ? "redo" : "undo");
/** A step that is being taken, and what it is on the other side when it is there. */
interface Taken {
  way: Way;
  step: Step;
  back?: Step | undefined;
}

/**
 * A way back for a Data Grid: each deed is one step, however many cells it changed. A cell that somebody else has
 * changed since keeps their value. Give what it returns to the grid's `features`.
 */
export function useGridHistory<Row>({
  limit = 100,
  labels,
  locale,
}: UseGridHistoryOptions = {}): GridHistory<Row> {
  const words = { ...defaultLabels, ...labels };
  const steps = useRef<Record<Way, Step[]>>({ undo: [], redo: [] });
  const grid = useRef<DataGridHandle<Row> | null>(null);
  /** The step that is being taken, while the grid asks the app for its values. */
  const taken = useRef<Taken | null>(null);
  const [can, setCan] = useState({ undo: false, redo: false });
  const show = () => {
    const { undo, redo } = steps.current;
    const next = { undo: undo.length > 0, redo: redo.length > 0 };
    setCan((last) => (last.undo === next.undo && last.redo === next.redo ? last : next));
  };

  /**
   * Takes over what the app has made of new values, such as a price that a server has rounded. Else the way from there
   * would take that for somebody else's change. What a later step has changed again is that one's.
   */
  const settle = (way: Way, step: Step | undefined) => {
    const list = steps.current[way];
    const at = step ? list.indexOf(step) : -1;
    if (!grid.current || !step || at < 0) return;
    // What the cells hold now, and what they held until then.
    const [here, there] =
      way === "undo" ? (["value", "before"] as const) : (["before", "value"] as const);
    const { getState, getRowId, value } = grid.current;
    const { rows, columns } = getState();
    const nameOf = ({ id, column }: GridPlace) => `${column}\n${id}`;
    const later = new Set(list.slice(at + 1).flatMap((each) => each.map(nameOf)));
    const ids = new Set(step.map(({ id }) => id));
    const rowOf = new Map(
      rows.filter((row) => ids.has(getRowId(row))).map((row) => [getRowId(row), row]),
    );
    const columnOf = new Map(columns.map((column) => [column.id, column]));
    step.forEach((cell, place) => {
      const row = rowOf.get(cell.id);
      const column = columnOf.get(cell.column);
      if (row === undefined || !column || later.has(nameOf(cell))) return;
      const now = value(row, column);
      // Still the old one where the app hasn't got to it.
      if (!isSameValue(now, cell[there])) step[place] = { ...cell, [here]: now };
    });
  };

  const onChange = useStableCallback(
    (changes: readonly GridChange[], _by: string, saved: Promise<unknown> | undefined) => {
      const { undo, redo } = steps.current;
      const own = taken.current;
      const made = [...changes];
      if (!own) {
        undo.push(made);
        undo.splice(0, undo.length - limit);
        redo.length = 0;
        show();
      }
      // Once the grid has drawn the app's answer.
      const later = () =>
        setTimeout(() => (own ? settle(other(own.way), own.back) : settle("undo", made)));
      if (!saved) later();
      saved?.then(later, () => {
        // Refused, so the old values are back: there is nothing to undo, or it can be tried again.
        const { current } = steps;
        const gone = own ? own.back : made;
        for (const way of ["undo", "redo"] as const) {
          current[way] = current[way].filter((step) => step !== gone);
        }
        if (own) current[own.way].push(own.step);
        show();
      });
    },
  );

  const go = useStableCallback((way: Way) => {
    const { current } = grid;
    if (!current) return;
    const from = steps.current[way];
    const to = steps.current[other(way)];
    const { format } = new Intl.NumberFormat(locale);
    let step = from.pop();
    // A step whose cells have all gone or been changed since would do nothing: the one before it is meant.
    for (; step; step = from.pop()) {
      const wanted = step.map(({ id, column, value, before }) =>
        way === "undo"
          ? { id, column, value: before, before: value }
          : { id, column, value, before },
      );
      const own: Taken = { way, step };
      taken.current = own;
      const { changes, skipped } = current.change(wanted, way);
      taken.current = null;
      const [first] = changes;
      if (!first) continue;
      own.back =
        way === "undo"
          ? changes.map(({ value, before, ...cell }) => ({ ...cell, value: before, before: value }))
          : [...changes];
      to.push(own.back);
      // A button for it keeps the focus.
      if (current.element()?.matches(":focus-within")) current.focus(first);
      else current.reveal(first);
      current.announce(
        words[way === "undo" ? "undone" : "redone"](
          format(changes.length),
          skipped ? format(skipped) : undefined,
        ),
      );
      break;
    }
    if (!step) current.announce(way === "undo" ? words.nothingToUndo : words.nothingToRedo);
    show();
  });

  return useMemo(
    (): GridHistory<Row> => ({
      id: "history",
      attach(given) {
        grid.current = given;
        return () => {
          grid.current = null;
        };
      },
      onChange,
      onKeyDown(event) {
        if (!(event.ctrlKey || event.metaKey) || event.altKey) return;
        const letter = letterOf(event);
        if (letter !== "z" && !(letter === "y" && !event.shiftKey)) return;
        event.preventDefault();
        go(letter === "y" || event.shiftKey ? "redo" : "undo");
      },
      undo: () => go("undo"),
      redo: () => go("redo"),
      canUndo: can.undo,
      canRedo: can.redo,
      clear() {
        steps.current = { undo: [], redo: [] };
        setCan({ undo: false, redo: false });
      },
    }),
    [can, go, onChange],
  );
}
