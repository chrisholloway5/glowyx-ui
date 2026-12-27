"use client";

import { useMemo, useRef, useState } from "react";
import { useGridFill } from "../../hooks/use-grid-fill.js";
import { useStableCallback } from "../../hooks/use-stable-callback.js";
import { copyText } from "../../lib/copy-text.js";
import type { DataGridHandle, GridFeature } from "../../lib/data-grid-store.js";
import {
  type BlockArea,
  markedArea,
  type PastePlan,
  pasteInto,
  planPaste,
  readBlock,
  writeBlock,
} from "../../lib/grid-block.js";
import { letterOf } from "../../lib/key-letter.js";
import type { DataColumn } from "../../lib/table-model.js";
import { PastePreview, type PastePreviewLabels } from "./data-grid-paste-preview.js";

/** The words of a grid's clipboard. Numbers come as text, written for the reader's language. */
export interface GridClipboardLabels extends PastePreviewLabels {
  /** Said aloud: "Copied 3 rows by 2 columns". */
  copied: (rows: string, columns: string) => string;
  /** Said aloud: "Cut 3 rows by 2 columns, 1 skipped". `skipped` is how many cells can't be changed, missing for none. */
  cut: (rows: string, columns: string, skipped: string | undefined) => string;
  /**
   * Said aloud: "Pasted 24 cells, 2 skipped, 1 marked as wrong". `skipped` and `wrong` are missing when there are none.
   */
  pasted: (count: string, skipped: string | undefined, wrong: string | undefined) => string;
  /** Said aloud: "Filled 12 cells, 2 skipped". */
  filled: (count: string, skipped: string | undefined) => string;
  /** Said aloud when the browser doesn't let a button copy. Default "The browser didn't allow it to be copied". */
  refused: string;
  /** Said when no rows could be added, with the error's message: "No rows could be added. The list is closed.". */
  notAdded: (reason: string | undefined) => string;
}

export interface UseGridClipboardOptions<Row> {
  /** Puts the names of the columns above what is copied. Default `false`. */
  copyHeaders?: boolean | undefined;
  /**
   * What to do when a block has more rows than there is room for: ask, add rows, or leave the rest out. Rows can only
   * be added with `onAddRows`. Default `"ask"`.
   */
  onPasteOverflow?: "ask" | "add-rows" | "cut" | undefined;
  /**
   * Add so many empty rows at the end of yours. A promise shows that they are being added. The paste waits for them
   * until ten seconds after that.
   */
  // biome-ignore lint/suspicious/noConfusingVoidType: a function that returns nothing fits as well
  onAddRows?: ((count: number) => void | Promise<unknown>) | undefined;
  /** Whether marked cells can be filled from their first ones, with keys and by dragging a corner. Default `true`. */
  fill?: boolean | undefined;
  /** From how many cells on a paste is shown before it is done. `Infinity` for never. Default `200`. */
  previewFrom?: number | undefined;
  /** Makes a value of a pasted text. Default: as the column's editor reads it. */
  parse?: ((text: string, column: DataColumn<Row>, row: Row) => unknown) | undefined;
  /** Makes a text of a value that is copied. Default: as the column's editor writes it. */
  format?: ((value: unknown, column: DataColumn<Row>, row: Row) => string) | undefined;
  /** Gets each sentence that is said to screen readers, for a message that everybody sees. */
  onMessage?: ((message: string) => void) | undefined;
  /** The words, for another language. */
  labels?: Partial<GridClipboardLabels> | undefined;
  /** For the numbers in them. Default: the reader's own. */
  locale?: Intl.LocalesArgument | undefined;
}

/** A feature for `DataGrid`, and what buttons need. */
export interface GridClipboard<Row> extends GridFeature<Row> {
  /** Copies what is marked. Call it in the press itself. */
  copyRange: () => Promise<void>;
  /** Pastes a text at the marked cells, as Ctrl and V do. */
  paste: (text: string) => void;
  /** Fills what is marked from its first row or column. */
  fillRange: (direction: "down" | "end") => void;
}

const some = (count: string, one: string) => `${count} ${one}${count === "1" ? "" : "s"}`;
const but = (skipped: string | undefined) => (skipped ? `, ${skipped} skipped` : "");
const block = (word: string) => (rows: string, columns: string, skipped?: string) =>
  `${word} ${some(rows, "row")} by ${some(columns, "column")}${but(skipped)}`;
const cells = (word: string) => (count: string, skipped: string | undefined) =>
  `${word} ${some(count, "cell")}${but(skipped)}`;

const defaultLabels: Omit<GridClipboardLabels, keyof PastePreviewLabels> = {
  copied: block("Copied"),
  cut: block("Cut"),
  pasted: (count, skipped, wrong) =>
    `${cells("Pasted")(count, skipped)}${wrong ? `, ${wrong} marked as wrong` : ""}`,
  filled: cells("Filled"),
  refused: "The browser didn't allow it to be copied",
  notAdded: (reason) => `No rows could be added.${reason ? ` ${reason}` : ""}`,
};

/** A paste that waits: for an answer, or for new rows. It knows its cells by their ids, as rows come and go meanwhile. */
interface Waiting<Row> {
  block: readonly (readonly string[])[];
  plan: PastePlan<Row>;
  busy?: boolean | undefined;
  error?: string | undefined;
}

const FIELDS = "input:not([type=checkbox]),textarea,select,[contenteditable]";
const KINDS = ["copy", "cut", "paste"] as const;
/** How long new rows may take after the app's answer, in milliseconds. Later ones are somebody else's. */
const LATE = 10_000;

/**
 * Copy, cut, paste and fill for a Data Grid, to and from spreadsheets. It uses the browser's own events, so nobody is
 * asked for a permission. Give what it returns to the grid's `features`.
 */
export function useGridClipboard<Row>(
  options: UseGridClipboardOptions<Row> = {},
): GridClipboard<Row> {
  const { onPasteOverflow = "ask", previewFrom = 200, fill: canFill = true } = options;
  const { labels, locale } = options;
  const words = { ...defaultLabels, ...labels };
  const held = useRef<DataGridHandle<Row> | null>(null);
  /** Ends the wait for new rows. */
  const wait = useRef<(() => void) | null>(null);
  const [waiting, setWaiting] = useState<Waiting<Row> | null>(null);

  const count = (value: number) => new Intl.NumberFormat(locale).format(value);
  const orNone = (value: number) => (value > 0 ? count(value) : undefined);
  const tell = (message: string) => {
    held.current?.announce(message);
    options.onMessage?.(message);
  };
  const { fill, corner } = useGridFill<Row>({
    grid: () => held.current,
    tell: (filled, skipped) => tell(words.filled(count(filled), orNone(skipped))),
  });

  const written = (grid: DataGridHandle<Row>, area: BlockArea) =>
    writeBlock(grid, area, { header: options.copyHeaders ?? false, format: options.format });

  const put = (grid: DataGridHandle<Row>, plan: PastePlan<Row>) => {
    const { changes, skipped } = grid.change(plan.changes, "paste");
    const first = plan.changes[0];
    const end = plan.changes.at(-1);
    if (first && end) {
      grid.select({ from: first, to: end });
      grid.reveal(first);
    }
    const left = skipped + plan.rowsOver * plan.area.wide + plan.columnsOver * plan.area.high;
    // Where it held the same already it is pasted all the same.
    const done = plan.changes.length - skipped;
    tell(words.pasted(count(Math.max(done, changes.length)), orNone(left), orNone(plan.wrong)));
    setWaiting(null);
  };

  /** Asks for rows, and pastes into them once the grid has them. */
  const add = (grid: DataGridHandle<Row>, { block, plan }: Waiting<Row>) => {
    const { onAddRows, parse } = options;
    const { rowsOver, changes, wrong, columns } = plan;
    const before = new Set(grid.getState().rows.map(grid.getRowId));
    const arrive = () => {
      if (wait.current !== stop) return;
      const added = grid.getState().rows.filter((row) => !before.has(grid.getRowId(row)));
      if (added.length < rowsOver) return;
      stop();
      // In a sorted sheet a new row may stand anywhere. It takes its line all the same.
      const first = block.length - rowsOver;
      const rest = pasteInto(grid, block, added.slice(0, rowsOver), columns, parse, first);
      put(grid, {
        ...plan,
        changes: [...changes, ...rest.changes],
        wrong: wrong + rest.wrong,
        rowsOver: 0,
      });
    };
    const fail = (reason?: unknown) => {
      // Somebody has left it, or has pasted something else.
      if (wait.current !== stop) return;
      stop();
      const error = words.notAdded((reason instanceof Error && reason.message) || undefined);
      setWaiting((last) => last && { ...last, busy: false, error });
      tell(error);
    };
    let seen = grid.getState().rows;
    const end = grid.subscribe(() => {
      const { rows } = grid.getState();
      if (rows === seen) return;
      seen = rows;
      // The grid is still drawing.
      queueMicrotask(arrive);
    });
    let timer: ReturnType<typeof setTimeout> | undefined;
    const stop = () => {
      end();
      clearTimeout(timer);
      wait.current = null;
    };
    wait.current = stop;
    setWaiting((last) => last && { ...last, busy: true, error: undefined });
    new Promise((done) => done(onAddRows?.(rowsOver))).then(() => {
      if (wait.current === stop) timer = setTimeout(fail, LATE);
    }, fail);
  };

  const paste = useStableCallback((text: string, html?: string) => {
    const grid = held.current;
    const marked = grid && markedArea(grid.getState());
    if (!grid || !marked) return;
    const block = readBlock(text, html);
    if (block.length === 0) return;
    wait.current?.();
    const plan = planPaste(grid, block, marked, options.parse);
    const isOver = plan.rowsOver > 0 && onPasteOverflow !== "cut";
    const mustAsk = plan.changes.length >= previewFrom || (isOver && onPasteOverflow === "ask");
    if (mustAsk) setWaiting({ block, plan });
    else if (isOver && options.onAddRows) add(grid, { block, plan });
    else put(grid, plan);
  });

  const copy = useStableCallback(async () => {
    const grid = held.current;
    const area = grid && markedArea(grid.getState());
    if (!area) return;
    const isDone = await copyText(written(grid, area));
    tell(isDone ? words.copied(count(area.high), count(area.wide)) : words.refused);
  });

  /**
   * The browser's own events. They count only for somebody who is on a cell, and not in a field. Where the focus is
   * says that: Firefox and Safari send them to what is selected as text, which is nothing here, or to the page.
   */
  const listen = useStableCallback((event: ClipboardEvent) => {
    const grid = held.current;
    const element = grid?.element();
    if (!grid || !element || event.defaultPrevented || grid.getState().edit) return;
    const focused = (element.getRootNode() as Document | ShadowRoot).activeElement;
    // A field of the app's own in a cell, too.
    if (!focused || !element.contains(focused) || focused.matches(FIELDS)) return;
    const area = markedArea(grid.getState());
    if (!area) return;
    const isPaste = event.type.endsWith("paste");
    if (event.type.startsWith("before")) {
      // Safari sends the event itself only when somebody wants it.
      event.preventDefault();
      return;
    }
    const { clipboardData } = event;
    if (!clipboardData) return;
    event.preventDefault();
    if (isPaste) {
      paste(clipboardData.getData("text/plain"), clipboardData.getData("text/html"));
      return;
    }
    const { text, html } = written(grid, area);
    clipboardData.setData("text/plain", text);
    clipboardData.setData("text/html", html);
    const size = [count(area.high), count(area.wide)] as const;
    if (event.type === "copy") return tell(words.copied(...size));
    const { rows, columns } = grid.getState();
    const { changes, skipped } = grid.change(
      rows
        .slice(area.top, area.top + area.high)
        .flatMap((row) =>
          columns
            .slice(area.left, area.left + area.wide)
            .map(({ id }) => ({ id: grid.getRowId(row), column: id })),
        ),
      "cut",
    );
    // Where nothing can be changed it is on the clipboard all the same, and stays in the cells too.
    if (skipped > 0 && changes.length === 0) tell(words.copied(...size));
    else tell(words.cut(...size, orNone(skipped)));
  });

  const attach = useStableCallback((grid: DataGridHandle<Row>) => {
    held.current = grid;
    const page = grid.element()?.ownerDocument;
    const names = KINDS.flatMap((kind) => [kind, `before${kind}`]);
    for (const name of names) page?.addEventListener(name, listen as (event: Event) => void);
    return () => {
      for (const name of names) page?.removeEventListener(name, listen as (event: Event) => void);
      wait.current?.();
      held.current = null;
    };
  });

  const answer = useStableCallback((how: "cut" | "add-rows") => {
    const grid = held.current;
    if (!grid || !waiting) return;
    if (how === "add-rows") add(grid, waiting);
    else put(grid, waiting.plan);
  });
  const cancel = useStableCallback(() => {
    wait.current?.();
    setWaiting(null);
  });

  const canAddRows = options.onAddRows !== undefined && onPasteOverflow !== "cut";
  const feature = useMemo(
    (): GridClipboard<Row> => ({
      id: "clipboard",
      attach,
      onKeyDown(event) {
        const { ctrlKey, metaKey, altKey, shiftKey } = event;
        if (!canFill || !(ctrlKey || metaKey) || altKey || shiftKey) return;
        const letter = letterOf(event);
        if (letter !== "d" && letter !== "r") return;
        // Nothing can be filled in a sheet to read, and the keys stay the browser's.
        if (event.currentTarget.getAttribute("aria-readonly") === "true") return;
        // In place of a bookmark, and of loading the page again.
        event.preventDefault();
        fill(letter === "d" ? "down" : "end");
      },
      corner: canFill ? corner : undefined,
      copyRange: copy,
      paste: (text) => paste(text),
      fillRange: fill,
    }),
    [attach, canFill, corner, copy, fill, paste],
  );
  return useMemo(
    () => ({
      ...feature,
      aside: waiting && (
        <PastePreview
          plan={{ ...waiting.plan, count: waiting.plan.changes.length }}
          onPaste={answer}
          onCancel={cancel}
          canAddRows={canAddRows}
          busy={waiting.busy}
          error={waiting.error}
          labels={labels}
          locale={locale}
        />
      ),
    }),
    [feature, waiting, answer, cancel, canAddRows, labels, locale],
  );
}
