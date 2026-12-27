"use client";

import { mergeProps } from "@base-ui/react/merge-props";
import { cn } from "cn";
import { type CSSProperties, type HTMLAttributes, memo, useEffect, useRef } from "react";
import type { GridColumns } from "../../lib/data-grid-columns.js";
import {
  cellFrame,
  cellHeights,
  cellLines,
  cellRoom,
  keepInside,
  pinOf,
} from "../../lib/data-grid-look.js";
import {
  type CellMark,
  type GridEditor,
  type GridEditorProps,
  heldValue,
  sign,
} from "../../lib/data-grid-store.js";
import { observeSize } from "../../lib/observe-size.js";
import type { DataColumn } from "../../lib/table-model.js";
import { CellContent, contextOf, type GridView, readsRow } from "./data-grid-content.js";

/** What is marked has a tint, and a line around all of it. */
const marked =
  "data-selected:after:pointer-events-none data-selected:after:absolute data-selected:after:inset-0 data-selected:after:border-primary data-selected:after:bg-primary/10 data-selected:after:content-[''] data-[edge~=top]:after:border-t-2 data-[edge~=bottom]:after:border-b-2 data-[edge~=start]:after:border-s-2 data-[edge~=end]:after:border-e-2 forced-colors:data-selected:after:border-[Highlight]";
/** Something is said of the cell: a corner of it is cut in that colour. */
const toned =
  "data-tone:before:pointer-events-none data-tone:before:absolute data-tone:before:end-0 data-tone:before:top-0 data-tone:before:z-2 data-tone:before:border-s-8 data-tone:before:border-t-8 data-tone:before:border-s-transparent data-tone:before:content-[''] forced-colors:data-tone:before:border-s-[Canvas] data-[tone=error]:before:border-t-destructive data-[tone=info]:before:border-t-info data-[tone=warning]:before:border-t-warning";
/** Somebody who is there reads all of a text that is cut. */
const whole =
  "group-focus-within/cell:absolute group-focus-within/cell:inset-x-0 group-focus-within/cell:top-0 group-focus-within/cell:z-1 group-focus-within/cell:flex group-focus-within/cell:max-h-40 group-focus-within/cell:min-h-full group-focus-within/cell:flex-col group-focus-within/cell:justify-center-safe group-focus-within/cell:overflow-y-auto group-focus-within/cell:whitespace-pre-line group-focus-within/cell:wrap-break-word group-focus-within/cell:bg-card group-focus-within/cell:outline-2 group-focus-within/cell:outline-ring group-focus-within/cell:-outline-offset-2 *:[text-align:-webkit-match-parent] *:supports-[text-align:match-parent]:[text-align:match-parent]";

/** What stands at a cell, inside the box that the rows scroll in. */
function Note({ className, ...props }: HTMLAttributes<HTMLSpanElement>) {
  const note = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const { current } = note;
    // Each time it is shown, and when it says something else.
    return current ? observeSize(current, () => keepInside(current, true)) : undefined;
  }, []);
  return (
    <span
      ref={note}
      data-slot="data-grid-note"
      className={cn(
        "absolute top-full z-5 mt-1 hidden w-max max-w-64 rounded-md border border-border bg-popover px-2 py-1 text-start font-normal text-popover-foreground text-xs shadow-md group-focus-within/cell:block group-hover/cell:block",
        className,
      )}
      {...props}
    />
  );
}

/** A finger's drag scrolls. It pulls these to mark more. */
const Pull = ({
  view,
  corner,
  className,
}: {
  view: GridView;
  corner: "start" | "end";
  className: string;
}) => (
  <span
    aria-hidden="true"
    data-slot="data-grid-pull"
    data-range-handle={corner}
    onPointerDown={(event) => view.press(corner, event)}
    className={cn(
      "absolute z-2 hidden size-6 touch-none place-items-center pointer-coarse:grid before:size-3 before:rounded-full before:border-2 before:border-background before:bg-primary before:content-['']",
      className,
    )}
  />
);

interface GridCellProps {
  view: GridView;
  layout: GridColumns;
  row: unknown;
  id: string;
  /** Its place, from 0. */
  y: number;
  x: number;
  column: DataColumn<unknown>;
  /** What is to be seen of it, as the bits of `sign`. */
  signs: number;
  mark: CellMark | undefined;
}

const sameMark = (a: CellMark | undefined, b: CellMark | undefined) =>
  a === b ||
  (a !== undefined &&
    b !== undefined &&
    a.text === b.text &&
    a.tone === b.tone &&
    a.busy === b.busy &&
    "value" in a === "value" in b &&
    Object.is(a.value, b.value));

/** One cell. It draws again when its own value, its signs or its marks change. */
export const GridCell = memo(
  function GridCell({ view, layout, row, id, y, x, column, signs, mark }: GridCellProps) {
    const { size, lines, commit, cancel, isWide } = view;
    const has = (bit: number) => (signs & bit) !== 0;
    const value = heldValue(column, row, mark);
    const editor = view.editorOf(column);
    const isEdited = has(sign.edited);
    const edit = isEdited ? view.store.getState().edit : null;
    const isFixed = has(sign.fixed);
    const isOdd = isFixed && !view.isFixed;

    const wrong = view.problemOf(column, row, value);
    const note = [wrong, mark?.text].filter(Boolean).join(" ");
    const noteId = `${view.id}-${y}-${x}`;
    const tone = wrong ? "error" : (mark?.tone ?? (note && !mark?.busy ? "info" : undefined));

    const pin = pinOf(layout, x);
    const edges = (["top", "bottom", "start", "end"] as const).filter((edge) => has(sign[edge]));
    const isHeader = column.rowHeader === true;
    const Tag = isHeader ? "th" : "td";
    const attributes: HTMLAttributes<HTMLTableCellElement> & Record<`data-${string}`, unknown> = {
      "data-slot": "data-grid-cell",
      "data-grid-cell": `${y}:${x}`,
      "data-column": column.id,
      "data-active": has(sign.active) ? "" : undefined,
      "data-selected": isWide && has(sign.marked) ? "" : undefined,
      "data-edge": isWide && edges.length > 0 ? edges.join(" ") : undefined,
      "data-pin": pin?.side,
      "data-tone": tone,
      "data-busy": mark?.busy ? "" : undefined,
      tabIndex: has(sign.active) ? 0 : -1,
      "aria-colindex": x + 1,
      "aria-selected": has(sign.marked),
      "aria-readonly": isOdd || undefined,
      "aria-invalid": tone === "error" || undefined,
      "aria-describedby": note ? noteId : undefined,
      style: pin?.style as CSSProperties | undefined,
      className: cn(
        "group/cell cursor-cell select-none p-0 text-start align-middle font-normal",
        cellHeights[size],
        cellLines[lines],
        cellFrame,
        marked,
        toned,
        pin ? "sticky z-3 bg-card" : "relative",
        pin?.line,
        // What hangs out of a cell that stays lies over the ones below it.
        pin && (has(sign.active) || isEdited ? "z-4" : "hover:z-4"),
        column.align === "end" && "text-end tabular-nums",
        column.align === "center" && "text-center",
        isHeader && "font-medium",
        (isOdd || mark?.busy) && "text-muted-foreground",
        tone === "error" && "text-destructive",
      ),
    };
    let own = attributes;
    if (view.features.some(({ cellProps }) => cellProps)) {
      const context = contextOf(view, id, column, value);
      for (const { cellProps } of view.features) {
        const more = cellProps?.(row, context);
        if (more) own = mergeProps<"td">(own, more) as typeof attributes;
      }
    }

    return (
      <Tag {...(isHeader && { scope: "row" })} {...own}>
        {editor && !isFixed && (isEdited || editor.always) ? (
          <Editing
            editor={editor}
            value={(edit && "value" in edit ? edit.value : value) ?? null}
            firstKey={edit?.firstKey}
            onCommit={(next, move) => commit({ id, column: column.id }, next, move)}
            onCancel={cancel}
            row={row}
            column={column}
            label={view.nameOf(row, column)}
            error={wrong}
            describedBy={note ? noteId : undefined}
            locale={view.locale}
          />
        ) : (
          <div
            data-slot="data-grid-text"
            className={cn(
              cellRoom[size],
              column.cell ? "overflow-hidden" : cn("truncate", whole),
              mark?.busy && "motion-safe:animate-pulse",
            )}
          >
            <CellContent view={view} row={row} id={id} column={column} value={value} />
          </div>
        )}
        {note && (
          <Note
            id={noteId}
            className={cn(
              // Known beforehand, so that nobody can scroll to where it would have been.
              has(sign.last) && "top-auto bottom-full mt-0 mb-1",
              x === layout.starts.length - 2 ? "end-0" : "start-0",
            )}
          >
            {note}
          </Note>
        )}
        {isWide && has(sign.top) && has(sign.start) && (
          <Pull view={view} corner="start" className="-start-3 -top-3" />
        )}
        {isWide && has(sign.bottom) && has(sign.end) && (
          <>
            <Pull view={view} corner="end" className="-end-3 -bottom-3" />
            {view.features.map(
              ({ id: feature, corner }) =>
                corner && (
                  <span
                    key={feature}
                    aria-hidden="true"
                    data-slot="data-grid-corner"
                    onPointerDown={(event) => view.press("end", event)}
                    className="contents"
                  >
                    {corner}
                  </span>
                ),
            )}
          </>
        )}
      </Tag>
    );
  },
  (a, b) =>
    a.view === b.view &&
    a.layout === b.layout &&
    a.id === b.id &&
    a.y === b.y &&
    a.x === b.x &&
    a.column === b.column &&
    a.signs === b.signs &&
    sameMark(a.mark, b.mark) &&
    (a.row === b.row ||
      (!b.column.validate &&
        !readsRow(b.view, b.column) &&
        Object.is(heldValue(a.column, a.row), heldValue(b.column, b.row)))),
);

const Editing = ({ editor: Editor, ...props }: GridEditorProps & { editor: GridEditor }) => (
  <Editor {...props} />
);
