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
import { heard, type Refused } from "./bulk-change-answer";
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
  /**
   * Changes the records. When nothing at all went through it rejects, or answers with
   * `{ ok: false, message }`.
   */
  onChange?: (
    ids: readonly string[],
    changes: readonly Change[],
    options: BulkOptions,
  ) => Promise<BulkAnswer | Refused>;
  /**
   * Puts the old values back where the new ones still stand, and answers with the ids of those records.
   * Without it there is no Undo.
   */
  onUndo?: ((done: readonly Done[]) => Promise<readonly string[] | Refused>) | null;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  labels?: Partial<typeof ourLabels>;
  locale?: string;
}

interface Row extends Change {
  key: number;
}

type Phase =
  | { is: "choosing"; note?: string | null; wrong?: boolean }
  | { is: "running"; done: number; entries: readonly Entry[]; isStopping?: boolean }
  | { is: "finished"; outcome: Outcome; busy?: boolean };

const empty: Change = { field: "", verb: "set", value: null };

/** Changes some fields of many records at once, and shows before what that makes of each of them. */
export function BulkChange({
  title = text.title,
  summary = text.summary,
  records = ourRecords,
  fields = ourFields,
  onChange: givenChange,
  onUndo: givenUndo,
  open: givenOpen,
  onOpenChange,
  labels: ownLabels,
  locale = ourLocale,
  className,
  ...props
}: BulkChangeProps) {
  const labels = { ...ourLabels, ...ownLabels };
  const isSample = givenChange === undefined;
  const onChange = givenChange ?? sampleChange;
  // An Undo that only pretends has no place beside a change that was made.
  const onUndo = givenUndo ?? (isSample && givenUndo !== null ? sampleUndo : null);
  const [ownOpen, setOwnOpen] = useState(false);
  const open = givenOpen ?? ownOpen;
  /** The records as they were when the dialog opened: what is ticked meanwhile isn't meant. */
  const [taken, setTaken] = useState(records);
  const [given, setRows] = useState<readonly Row[]>([{ ...empty, key: 0 }]);
  // A field that is gone meanwhile isn't changed either: its row asks for another one.
  const rows = given.map((row) =>
    fields.some(({ id }) => id === row.field) ? row : { ...empty, key: row.key },
  );
  const [phase, setPhase] = useState<Phase>({ is: "choosing" });
  const isRunning = phase.is === "running";
  const isUnderWay = isRunning || (phase.is === "finished" && phase.busy === true);
  const [wasOpen, setWasOpen] = useState(open);
  const [closedAt, setClosedAt] = useState<Phase | null>(null);
  if (open !== wasOpen) {
    setWasOpen(open);
    if (!open) setClosedAt(phase);
    // The page can close it while it runs. What has come of it since is still to be seen.
    else if (!isUnderWay && (closedAt === null || phase === closedAt)) {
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
  // On a second try only those are on their way that weren't changed by the first.
  const seen = phase.is === "running" ? { ...plan, changed: [...phase.entries] } : plan;
  const ready = rows.filter(isReady);
  const changedFields = fields.filter(({ id }) => ready.some(({ field }) => field === id));
  /** Tags can be added and others removed in one go. Any other field has one value to get. */
  const freeFor = (row: Row) =>
    fields.filter(
      ({ id, kind }) =>
        kind === "tags" || !rows.some((one) => one.key !== row.key && one.field === id),
    );

  function change(next: boolean, details?: { cancel: () => void }) {
    // Whoever closes it while it runs could think that it had stopped.
    if (!next && isUnderWay) return details?.cancel();
    setOwnOpen(next);
    onOpenChange?.(next);
  }

  function setRow(row: Row, next: Change) {
    setRows(rows.map((one) => (one.key === row.key ? { ...next, key: row.key } : one)));
    setPhase({ is: "choosing" });
  }

  async function run(entries: readonly Entry[], last?: Outcome) {
    const control = new AbortController();
    const { signal } = control;
    stop.current = control;
    wants.current = "main";
    setPhase({ is: "running", done: 0, entries });
    const result = await heard(
      () =>
        onChange(
          entries.map(({ record }) => record.id),
          ready.map(({ field, verb, value }) => ({ field, verb, value })),
          {
            signal,
            // One that comes late would open again what is finished.
            onProgress: (done) => {
              if (stop.current !== control) return;
              setPhase((now) => (now.is === "running" ? { ...now, done } : now));
            },
          },
        ),
      labels.failed,
    );
    stop.current = null;
    wants.current = result.ok || last ? "heading" : "main";
    if (!result.ok) {
      const { note } = result;
      setPhase(last ? { is: "finished", outcome: { ...last, note } } : { is: "choosing", note });
      return;
    }
    const reasons = new Map(result.answer.failed.map(({ id, reason }) => [id, reason]));
    // One that is in both lists isn't changed as it should be, and counts once.
    const isDone = new Set(result.answer.done.filter((id) => !reasons.has(id)));
    setPhase({
      is: "finished",
      outcome: {
        done: [...(last?.done ?? []), ...entries.filter(({ record }) => isDone.has(record.id))],
        failed: entries.flatMap((entry) => {
          const reason = reasons.get(entry.record.id);
          return reason === undefined ? [] : [{ entry, reason }];
        }),
        left: entries.filter(({ record: { id } }) => !isDone.has(id) && !reasons.has(id)),
        isStopped: signal.aborted,
      },
    });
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
    setPhase({ is: "finished", outcome: { ...outcome, note: null }, busy: true });
    const { done } = outcome;
    const result = await heard(
      () =>
        onUndo(done.map(({ record, after }) => ({ id: record.id, before: record.values, after }))),
      labels.undoFailed,
    );
    if (!result.ok) {
      setPhase({ is: "finished", outcome: { ...outcome, note: result.note } });
      return;
    }
    wants.current = "heading";
    const ids = new Set(result.answer);
    const back = done.filter(({ record }) => ids.has(record.id)).length;
    const undone = { back, later: done.length - back };
    setPhase({ is: "finished", outcome: { ...outcome, note: null, undone } });
  }

  const isFinished = phase.is === "finished";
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
              sampleNote={isSample ? sampleNote : null}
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
                                  setRows(rows.filter((one) => one.key !== row.key));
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
                  <ChangeLook plan={seen} fields={changedFields} labels={labels} locale={locale} />
                </div>
              </ResponsiveDialogBody>
              <ResponsiveDialogFooter className="flex-row flex-wrap items-center max-sm:[&>button]:flex-1">
                {phase.is === "running" ? (
                  <>
                    <Progress
                      value={phase.done}
                      max={phase.entries.length}
                      locale={locale}
                      className="min-w-40 flex-1"
                    >
                      <ProgressLabel>{labels.running}</ProgressLabel>
                      <ProgressValue />
                    </Progress>
                    <Button
                      ref={main}
                      variant="outline"
                      loading={phase.isStopping ?? false}
                      onClick={(event) => {
                        // It stands where Change stood: the second press of a double click isn't meant.
                        if (event.detail > 1) return;
                        stop.current?.abort();
                        setPhase({ ...phase, isStopping: true });
                      }}
                    >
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
