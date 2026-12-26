"use client";

import { cn } from "cn";
import {
  Button,
  InlineMessage,
  Progress,
  ProgressLabel,
  ProgressValue,
  ResponsiveDialog,
  ResponsiveDialogBody,
  ResponsiveDialogContent,
  ResponsiveDialogFooter,
  ResponsiveDialogHeader,
  ResponsiveDialogTitle,
} from "glowyx-ui";
import { PencilLineIcon, PlusIcon } from "lucide-react";
import { type ComponentPropsWithoutRef, type ReactNode, useEffect, useRef, useState } from "react";
import { type Entry, isReady, planOf } from "./bulk-change-apply";
import {
  type BulkField,
  type BulkRecord,
  type Change,
  fields as ourFields,
  labels as ourLabels,
  locale as ourLocale,
  records as ourRecords,
  text,
  type Values,
} from "./bulk-change-data";
import { ChangeDone, type Outcome } from "./bulk-change-done";
import { ChangeRow } from "./bulk-change-fields";
import { ChangeLook } from "./bulk-change-look";
import { sampleChange, sampleNote, sampleUndo } from "./bulk-change-sample";

export interface BulkOptions {
  /** Stop was pressed: begin with no further record. What is changed stays so. */
  signal: AbortSignal;
  /** Tells how many are done. */
  onProgress: (done: number) => void;
}

export interface BulkAnswer {
  /** The ids of those that are changed. */
  done: readonly string[];
  /** Those that could not be, with why. What is in neither list was not reached. */
  failed: readonly { id: string; reason: string }[];
}

/** A record that is changed, with its values before and after. */
export interface Done {
  id: string;
  before: Values;
  after: Values;
}

export interface BulkChangeProps
  extends Omit<ComponentPropsWithoutRef<"div">, "title" | "children" | "onChange"> {
  /** The dialog's title. */
  title?: ReactNode;
  /** Beside the button: how many are picked. */
  summary?: ReactNode;
  /** The picked records. While the dialog is open it keeps to those it was opened with. */
  records?: readonly BulkRecord[];
  /** What can be changed. */
  fields?: readonly BulkField[];
  /** Changes the records. Rejects when nothing at all went through. */
  onChange?: (
    ids: readonly string[],
    changes: readonly Change[],
    options: BulkOptions,
  ) => Promise<BulkAnswer>;
  /**
   * Puts the old values back where the new ones still stand, and answers with the ids of those records.
   * `null` takes Undo away.
   */
  onUndo?: ((done: readonly Done[]) => Promise<readonly string[]>) | null;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  labels?: Partial<typeof ourLabels>;
  locale?: string;
}

interface Row extends Change {
  key: number;
}

type Phase =
  | { is: "choosing"; note?: string; wrong?: boolean }
  | { is: "running"; done: number; of: number }
  | { is: "finished"; outcome: Outcome; busy?: boolean };

const empty: Change = { field: "", verb: "set", value: null };

/** Changes some fields of many records at once, and shows before what that makes of each of them. */
export function BulkChange({
  title = text.title,
  summary = text.summary,
  records = ourRecords,
  fields = ourFields,
  onChange = sampleChange,
  onUndo = sampleUndo,
  open: givenOpen,
  onOpenChange,
  labels: ownLabels,
  locale = ourLocale,
  className,
  ...props
}: BulkChangeProps) {
  const labels = { ...ourLabels, ...ownLabels };
  const [ownOpen, setOwnOpen] = useState(false);
  const open = givenOpen ?? ownOpen;
  /** The records as they were when the dialog opened: what is ticked meanwhile isn't meant. */
  const [taken, setTaken] = useState(records);
  const [rows, setRows] = useState<readonly Row[]>([{ ...empty, key: 0 }]);
  const [phase, setPhase] = useState<Phase>({ is: "choosing" });
  const [wasOpen, setWasOpen] = useState(open);
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) {
      setTaken(records);
      setRows([{ ...empty, key: 0 }]);
      setPhase({ is: "choosing" });
    }
  }
  const stop = useRef<AbortController | null>(null);
  const heading = useRef<HTMLElement>(null);
  /** Stop while it runs, and Change before. */
  const main = useRef<HTMLButtonElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const wants = useRef<"heading" | "main" | "wrong" | "last" | null>(null);
  const number = new Intl.NumberFormat(locale);

  // What was pressed is gone in the next phase, or a new control has come: the focus goes there.
  // biome-ignore lint/correctness/useExhaustiveDependencies: it looks for what the new state has drawn
  useEffect(() => {
    const controls = 'button[role="combobox"], input[role="combobox"]';
    if (wants.current === "heading") heading.current?.focus();
    if (wants.current === "main") main.current?.focus();
    if (wants.current === "wrong") {
      list.current?.querySelector<HTMLElement>('[role="combobox"][aria-invalid="true"]')?.focus();
    }
    if (wants.current === "last") {
      list.current?.lastElementChild?.querySelector<HTMLElement>(controls)?.focus();
    }
    wants.current = null;
  }, [phase, rows]);

  const plan = planOf(taken, rows);
  const { changed } = plan;
  const ready = rows.filter(isReady);
  const changedFields = fields.filter(({ id }) => ready.some(({ field }) => field === id));
  /** Tags can be added and others removed in one go. Any other field has one value to get. */
  const freeFor = (row: Row) =>
    fields.filter(
      ({ id, kind }) => kind === "tags" || !rows.some((one) => one !== row && one.field === id),
    );

  function change(next: boolean, details?: { cancel: () => void }) {
    // Whoever closes it while it runs could think that it had stopped.
    if (!next && phase.is === "running") return details?.cancel();
    setOwnOpen(next);
    onOpenChange?.(next);
  }

  function setRow(row: Row, next: Change) {
    setRows(rows.map((one) => (one === row ? { ...next, key: row.key } : one)));
    setPhase({ is: "choosing" });
  }

  async function run(entries: readonly Entry[], last?: Outcome) {
    const control = new AbortController();
    const { signal } = control;
    stop.current = control;
    wants.current = "main";
    setPhase({ is: "running", done: 0, of: entries.length });
    try {
      const { done, failed } = await onChange(
        entries.map(({ record }) => record.id),
        ready.map(({ field, verb, value }) => ({ field, verb, value })),
        {
          signal,
          // One that comes late would open again what is finished.
          onProgress: (done) =>
            stop.current === control && setPhase({ is: "running", done, of: entries.length }),
        },
      );
      stop.current = null;
      const reasons = new Map(failed.map(({ id, reason }) => [id, reason]));
      const isDone = new Set(done);
      wants.current = "heading";
      setPhase({
        is: "finished",
        outcome: {
          done: [...(last?.done ?? []), ...entries.filter(({ record }) => isDone.has(record.id))],
          failed: entries.flatMap((entry) => {
            const reason = reasons.get(entry.record.id);
            return reason === undefined ? [] : [{ entry, reason }];
          }),
          left: entries.filter(({ record: { id } }) => !isDone.has(id) && !reasons.has(id)),
        },
      });
    } catch (reason) {
      stop.current = null;
      const note = (reason instanceof Error && reason.message) || labels.failed;
      wants.current = last ? "heading" : "main";
      setPhase(last ? { is: "finished", outcome: { ...last, note } } : { is: "choosing", note });
    }
  }

  function submit() {
    if (rows.some((row) => !isReady(row))) {
      wants.current = "wrong";
      return setPhase({ is: "choosing", wrong: true });
    }
    if (changed.length === 0) return setPhase({ is: "choosing", note: labels.nothingToDo });
    void run(changed);
  }

  async function undo(outcome: Outcome) {
    if (!onUndo) return;
    setPhase({ is: "finished", outcome, busy: true });
    try {
      const { done } = outcome;
      const back = await onUndo(
        done.map(({ record, after }) => ({ id: record.id, before: record.values, after })),
      );
      wants.current = "heading";
      const undone = { back: back.length, later: done.length - back.length };
      setPhase({ is: "finished", outcome: { ...outcome, undone } });
    } catch {
      setPhase({ is: "finished", outcome: { ...outcome, note: labels.undoFailed } });
    }
  }

  const isFinished = phase.is === "finished";
  const isRunning = phase.is === "running";
  const canAdd = freeFor({ ...empty, key: -1 }).length > 0 && rows.length < fields.length + 1;

  return (
    <div
      {...props}
      className={cn(
        "flex w-full min-w-0 flex-wrap items-center justify-between gap-x-6 gap-y-3 p-4 text-foreground in-data-[slot=dashboard]:p-0",
        className,
      )}
    >
      {summary && <p className="wrap-anywhere min-w-0 text-sm">{summary}</p>}
      <Button variant="outline" disabled={records.length === 0} onClick={() => change(true)}>
        <PencilLineIcon aria-hidden="true" />
        {labels.open}
      </Button>
      <ResponsiveDialog open={open} onOpenChange={change}>
        <ResponsiveDialogContent
          closeLabel={labels.close}
          scroll="body"
          className={cn(!isFinished && "sm:max-w-[60rem]")}
        >
          <ResponsiveDialogHeader>
            <ResponsiveDialogTitle>{title}</ResponsiveDialogTitle>
          </ResponsiveDialogHeader>
          {phase.is === "finished" ? (
            <ChangeDone
              outcome={phase.outcome}
              busy={phase.busy ?? false}
              onRest={() => {
                const { failed, left } = phase.outcome;
                void run([...failed.map(({ entry }) => entry), ...left], phase.outcome);
              }}
              onUndo={onUndo && (() => void undo(phase.outcome))}
              onClose={() => change(false)}
              heading={heading}
              labels={labels}
              locale={locale}
              sampleNote={onChange === sampleChange ? sampleNote : null}
            />
          ) : (
            <>
              <ResponsiveDialogBody>
                <div className="grid grid-cols-[minmax(0,1fr)] gap-x-8 gap-y-6 md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
                  <fieldset disabled={isRunning} className="flex min-w-0 flex-col gap-3">
                    <legend className="mb-3 flex min-h-8 items-center font-medium text-sm">
                      {labels.what}
                    </legend>
                    <div ref={list} className="flex min-w-0 flex-col gap-3">
                      {rows.map((row) => (
                        <ChangeRow
                          key={row.key}
                          change={row}
                          onChange={(next) => setRow(row, next)}
                          onRemove={
                            rows.length === 1
                              ? null
                              : () => {
                                  wants.current = "last";
                                  setRows(rows.filter((one) => one !== row));
                                  setPhase({ is: "choosing" });
                                }
                          }
                          fields={freeFor(row)}
                          records={taken}
                          wrong={
                            phase.is === "choosing" && phase.wrong && !isReady(row)
                              ? row.field === ""
                                ? labels.needsField
                                : labels.needsValue
                              : null
                          }
                          labels={labels}
                          locale={locale}
                        />
                      ))}
                    </div>
                    {canAdd && (
                      <Button
                        variant="ghost"
                        size="sm"
                        className="self-start"
                        onClick={() => {
                          wants.current = "last";
                          const key = Math.max(...rows.map((row) => row.key)) + 1;
                          setRows([...rows, { ...empty, key }]);
                        }}
                      >
                        <PlusIcon aria-hidden="true" />
                        {labels.another}
                      </Button>
                    )}
                  </fieldset>
                  <ChangeLook plan={plan} fields={changedFields} labels={labels} locale={locale} />
                </div>
              </ResponsiveDialogBody>
              <ResponsiveDialogFooter className="flex-row flex-wrap items-center max-sm:[&>button]:flex-1">
                {phase.is === "running" ? (
                  <>
                    <Progress
                      value={phase.done}
                      max={phase.of}
                      locale={locale}
                      className="min-w-40 flex-1"
                    >
                      <ProgressLabel>{labels.running}</ProgressLabel>
                      <ProgressValue />
                    </Progress>
                    <Button ref={main} variant="outline" onClick={() => stop.current?.abort()}>
                      {labels.stop}
                    </Button>
                  </>
                ) : (
                  <>
                    <div className="me-auto min-w-0 grow basis-48 max-sm:basis-full">
                      <p role="status" className="text-sm">
                        {ready.length > 0 &&
                          labels.count(number.format(changed.length), number.format(taken.length))}
                      </p>
                      <InlineMessage tone="error" live="assertive">
                        {phase.note}
                      </InlineMessage>
                    </div>
                    <Button variant="outline" onClick={() => change(false)}>
                      {labels.cancel}
                    </Button>
                    <Button ref={main} onClick={submit}>
                      {labels.submit}
                    </Button>
                  </>
                )}
              </ResponsiveDialogFooter>
            </>
          )}
        </ResponsiveDialogContent>
      </ResponsiveDialog>
    </div>
  );
}
