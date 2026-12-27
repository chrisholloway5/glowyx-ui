"use client";

import { type ReactNode, useRef } from "react";
import type { PastePlan } from "../../lib/grid-block.js";
import { Button } from "./button.js";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "./dialog.js";

/** The words of a PastePreview. Numbers come as text, written for the reader's language. */
export interface PastePreviewLabels {
  /** The question: "Paste 1,200 cells?". */
  title: (count: string) => string;
  /** "12 can't be changed and stay as they are". */
  fixed: (count: string) => string;
  /** "3 would be marked as wrong, such as “abc”". */
  wrong: (count: string, example: string) => string;
  /** "5 rows are past the end of the sheet". */
  rowsOver: (count: string) => string;
  /** "2 columns are past its side and are left out". */
  columnsOver: (count: string) => string;
  /** Pastes. Default "Paste". */
  paste: string;
  /** The same when some rows don't fit. Default "Paste what fits". */
  pasteFit: string;
  /** "Add 5 rows and paste". */
  addRows: (count: string) => string;
  /** Default "Cancel". */
  cancel: string;
}

const some = (count: string, one: string, more: string) => `${count} ${count === "1" ? one : more}`;

const defaultLabels: PastePreviewLabels = {
  title: (count) => `Paste ${some(count, "cell", "cells")}?`,
  fixed: (count) => `${count} can't be changed and ${count === "1" ? "stays" : "stay"} as before`,
  wrong: (count, example) => `${count} would be marked as wrong, such as “${example}”`,
  rowsOver: (count) => `${some(count, "row is", "rows are")} past the end of the sheet`,
  columnsOver: (count) =>
    `${some(count, "column is", "columns are")} past its side and ${count === "1" ? "is" : "are"} left out`,
  paste: "Paste",
  pasteFit: "Paste what fits",
  addRows: (count) => `Add ${some(count, "row", "rows")} and paste`,
  cancel: "Cancel",
};

export interface PastePreviewProps {
  /** What would become of the pasted cells. */
  plan: Omit<PastePlan<never>, "changes" | "area" | "columns"> & { count: number };
  /** Goes on: with what fits, or with new rows for the rest. */
  onPaste: (how: "cut" | "add-rows") => void;
  /** Leaves it all, also while rows are being added. */
  onCancel: () => void;
  /** Whether rows can be added. Default `false`. */
  canAddRows?: boolean | undefined;
  /** The rows are being added. Default `false`. */
  busy?: boolean | undefined;
  /** What went wrong, in a sentence. */
  error?: ReactNode | undefined;
  /** The words, for another language. */
  labels?: Partial<PastePreviewLabels> | undefined;
  /** For the numbers. Default: the reader's own. */
  locale?: Intl.LocalesArgument | undefined;
}

/** Asks before a large block is pasted, or one that is longer than the sheet, and says what won't work. */
export function PastePreview({
  plan,
  onPaste,
  onCancel,
  canAddRows = false,
  busy = false,
  error,
  labels,
  locale,
}: PastePreviewProps) {
  const words = { ...defaultLabels, ...labels };
  const { format } = new Intl.NumberFormat(locale);
  const main = useRef<HTMLButtonElement>(null);
  const { count, fixed, wrong, example = "", rowsOver, columnsOver } = plan;
  const adds = rowsOver > 0 && canAddRows;
  const notes = [
    fixed > 0 && words.fixed(format(fixed)),
    wrong > 0 && words.wrong(format(wrong), example),
    rowsOver > 0 && words.rowsOver(format(rowsOver)),
    columnsOver > 0 && words.columnsOver(format(columnsOver)),
  ].filter((note) => note !== false);
  return (
    <Dialog open onOpenChange={(open) => !open && onCancel()}>
      <DialogContent size="sm" showCloseButton={false} initialFocus={main}>
        <DialogHeader>
          <DialogTitle>{words.title(format(count))}</DialogTitle>
        </DialogHeader>
        {notes.length > 0 && (
          <ul
            data-slot="paste-preview-notes"
            className="flex list-disc flex-col gap-1 ps-5 text-muted-foreground text-sm wrap-anywhere"
          >
            {notes.map((note) => (
              <li key={note}>{note}</li>
            ))}
          </ul>
        )}
        {error && (
          <p role="alert" data-slot="paste-preview-error" className="text-destructive text-sm">
            {error}
          </p>
        )}
        <DialogFooter>
          <DialogClose render={<Button variant="outline" />}>{words.cancel}</DialogClose>
          {(count > 0 || !adds) && (
            <Button
              ref={adds ? undefined : main}
              variant={adds ? "outline" : "default"}
              disabled={busy || count === 0}
              onClick={() => onPaste("cut")}
            >
              {rowsOver > 0 ? words.pasteFit : words.paste}
            </Button>
          )}
          {adds && (
            <Button ref={main} loading={busy} onClick={() => onPaste("add-rows")}>
              {words.addRows(format(rowsOver))}
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
