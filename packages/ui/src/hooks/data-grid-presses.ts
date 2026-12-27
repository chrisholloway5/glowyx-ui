"use client";

import { type HTMLAttributes, useRef } from "react";
import type { DataGridHandle, GridFeature } from "../lib/data-grid-store.js";
import type { useGridEdit } from "./data-grid-edit.js";
import type { CellPosition } from "./use-grid-cells.js";

const CELL = "[data-grid-cell]";
/** What has a use of its own for letters and Delete. */
const FIELDS = "input:not([type=checkbox]),textarea,select,[contenteditable]";

/** The cell that something stands in, but for a header. */
function cellFrom(target: EventTarget): CellPosition | null {
  const name = (target as Element).closest?.(CELL)?.getAttribute("data-grid-cell");
  const [row = -1, column = -1] = (name ?? "").split(":").map(Number);
  return name && row >= 0 ? { row, column } : null;
}

export interface GridPressesOptions<Row> {
  writing: ReturnType<typeof useGridEdit<Row>>;
  grid: DataGridHandle<Row>;
  features: readonly GridFeature<Row>[];
}

/** What keys and presses do on a cell, beside those that move and mark: they begin an edit or empty cells. */
export function useGridPresses<Row>({
  writing,
  grid,
  features,
}: GridPressesOptions<Row>): HTMLAttributes<HTMLTableElement> {
  /** The cell that a finger came down on, when somebody was on it already. */
  const tapped = useRef<Element | null>(null);
  return {
    onKeyDown(event) {
      const target = event.target as Element;
      if (event.defaultPrevented || writing.isOn() || !target.closest(CELL)) return;
      if (target.matches(FIELDS)) return;
      const { key, ctrlKey, metaKey, altKey, shiftKey } = event;
      const isHeld = ctrlKey || metaKey || altKey;
      if (key === "Tab" && !isHeld && writing.pass(shiftKey ? -1 : 1)) event.preventDefault();
      if ((key === "Delete" || key === "Backspace") && !isHeld && !shiftKey) {
        event.preventDefault();
        const { active, range } = grid.getState();
        if (active && !writing.isSpill(active))
          writing.empty(range ?? { start: active, end: active });
      }
      for (const feature of features) {
        if (!event.defaultPrevented) feature.onKeyDown?.(event, grid);
      }
    },
    onDoubleClick({ target }) {
      const cell = cellFrom(target);
      if (cell && !writing.isOn()) writing.start(cell);
    },
    onPointerDown({ target, pointerType, currentTarget }) {
      const cell = (target as Element).closest?.(CELL);
      const focused = (currentTarget.getRootNode() as Document).activeElement;
      tapped.current = pointerType === "touch" && cell?.contains(focused) ? cell : null;
      writing.endRun();
    },
    onClick({ target }) {
      const cell = tapped.current?.contains(target as Element) ? cellFrom(target) : null;
      tapped.current = null;
      if (cell && !writing.isOn()) writing.start(cell);
    },
  };
}
