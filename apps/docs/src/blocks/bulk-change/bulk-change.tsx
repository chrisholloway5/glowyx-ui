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
  useStableCallback,
} from "glowyx-ui";
import { PencilLineIcon, PlusIcon } from "lucide-react";
import { type ComponentPropsWithoutRef, type ReactNode, useEffect, useRef, useState } from "react";
import { heard, type Refused } from "./bulk-change-answer";
import { type Entry, isReady, planOf, type Tally } from "./bulk-change-apply";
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
  /** The number that somebody has agreed to. Refuse the whole change when more would change by now. */
  count: number;
}

export interface BulkAnswer {
  /** The ids of those that are changed. */
  done: readonly string[];
  /** Those that could not be, with why. What is in neither list was not reached. */
  failed: readonly { id: string; reason: string }[];
}

/** All that match a search, which the page doesn't have. Your server changes them by that search. */
export interface Matching {
  /** How many there are as far as the page knows. */
  count: number;
  /** Counts what the changes would do now. It is asked after each choice, and again before anything is changed. */
  onCount: (
    changes: readonly Change[],
    options: { signal: AbortSignal },
  ) => Promise<Tally | Refused>;
  onChange: (changes: readonly Change[], options: BulkOptions) => Promise<MatchingAnswer | Refused>;
}

export interface MatchingAnswer {
  /** How many are changed. */
  done: number;
  /** Those that could not be, with why. */
  failed: readonly { id: string; name: string; reason: string }[];
  /** Puts the old values back, and answers with how many. Without it there is no Undo. */
  undo?: () => Promise<number | Refused>;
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
  /** In place of the picked records all that match a search. `records` are then some of them to look at. */
  matching?: Matching | undefined;
  /**
   * Counts on your server what the changes would do to the picked records now. It is asked before anything is
   * changed: when more would change than the number somebody has read, they have to press again.
   */
  onCount?: (
    ids: readonly string[],
    changes: readonly Change[],
    options: { signal: AbortSignal },
  ) => Promise<Tally | Refused>;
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
  /** With it your page has a button of its own, and this draws the dialog alone. */
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  labels?: Partial<typeof ourLabels>;
  locale?: string;
}

interface Row extends Change {
  key: number;
}

type Phase =
  | { is: "choosing"; note?: string | null; wrong?: boolean; isCounting?: boolean }
  | {
      is: "running";
      done: number;
      count: number;
      entries: readonly Entry[];
      isStopping?: boolean;
    }
  | { is: "finished"; outcome: Result; busy?: boolean };

/** What has come of it, with what a second try and Undo need. */
interface Result extends Outcome {
  /** Those that are changed. Nobody has them where all that match were. */
  changed: readonly Entry[];
  rest: readonly Entry[];
  /** What your server gave to undo it with, one for each try. */
  undos: readonly NonNullable<MatchingAnswer["undo"]>[];
}

const noRecords: readonly BulkRecord[] = [];
const empty: Change = { field: "", verb: "set", value: null };

/** Changes some fields of many records at once, and shows before what that makes of each of them. */
export function BulkChange({
  title = text.title,
  summary = text.summary,
  records = ourRecords,
  matching,
  onCount,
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
  const isSample = givenChange === undefined && matching === undefined;
  const onChange = givenChange ?? sampleChange;
  // An Undo that only pretends has no place beside a change that was made.
  const onUndo = givenUndo ?? (isSample && givenUndo !== null ? sampleUndo : null);
  const [ownOpen, setOwnOpen] = useState(false);
  const open = givenOpen ?? ownOpen;
  /** The records as they were when the dialog opened: what is ticked meanwhile isn't meant. */
  const [taken, setTaken] = useState(records);
  const [all, setAll] = useState(matching);
  const isAll = all !== undefined;
  const [given, setRows] = useState<readonly Row[]>([{ ...empty, key: 0 }]);
  // A field that is gone meanwhile isn't changed either: its row asks for another one.
  const rows = given.map((row) =>
    fields.some(({ id }) => id === row.field) ? row : { ...empty, key: row.key },
  );
  const [phase, setPhase] = useState<Phase>({ is: "choosing" });
  const [tallied, setTallied] = useState<{ asked: string; tally: Tally | null } | null>(null);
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
      setAll(matching);
      setTallied(null);
      setRows([{ ...empty, key: 0 }]);
      setPhase({ is: "choosing" });
    }
  }
  const stop = useRef<AbortController | null>(null);
  const counting = useRef<AbortController | null>(null);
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
  const seen = phase.is === "running" && !isAll ? { ...plan, changed: [...phase.entries] } : plan;
  const ready = rows.filter(isReady);
  const changes = ready.map(({ field, verb, value }) => ({ field, verb, value }));
  const asked = JSON.stringify(changes);
  /** What your server has counted for these changes: nothing yet, or `null` when it could not. */
  const tally = tallied?.asked === asked ? tallied.tally : undefined;
  /** The number that stands there. */
  const count = tally?.changed ?? (isAll ? undefined : changed.length);
  const isCounting = phase.is === "choosing" && phase.isCounting === true;

  const askCount = useStableCallback((signal: AbortSignal) => {
    // Without anybody to ask it is the number that the page has.
    const known = { all: taken.length, changed: changed.length };
    const ids = changed.map(({ record }) => record.id);
    return heard(async () => {
      if (all) return all.onCount(changes, { signal });
      return onCount ? onCount(ids, changes, { signal }) : known;
    }, labels.notCounted);
  });
  const wantsCount =
    open && isAll && changes.length > 0 && tally === undefined && phase.is === "choosing";
  useEffect(() => {
    if (!wantsCount || isCounting) return;
    const control = new AbortController();
    void askCount(control.signal).then((result) => {
      if (control.signal.aborted) return;
      setTallied({ asked, tally: result.ok ? result.answer : null });
    });
    return () => control.abort();
  }, [wantsCount, isCounting, asked, askCount]);
  // Whoever closes it while it counts wants no change.
  useEffect(() => {
    if (!open) counting.current?.abort();
    return () => counting.current?.abort();
  }, [open]);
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

  async function run(entries: readonly Entry[], count: number, last?: Result) {
    const control = new AbortController();
    const { signal } = control;
    stop.current = control;
    wants.current = "main";
    setPhase({ is: "running", done: 0, count, entries });
    const options: BulkOptions = {
      signal,
      count,
      // One that comes late would open again what is finished.
      onProgress: (done) => {
        if (stop.current !== control) return;
        setPhase((now) => (now.is === "running" ? { ...now, done } : now));
      },
    };
    const ids = entries.map(({ record }) => record.id);
    const result = await heard<MatchingAnswer | Told>(async () => {
      if (all) return all.onChange(changes, options);
      const answer = await onChange(ids, changes, options);
      return "ok" in answer ? answer : toldOf(answer, entries);
    }, labels.failed);
    stop.current = null;
    wants.current = result.ok || last ? "heading" : "main";
    if (!result.ok) {
      const { note } = result;
      setPhase(last ? { is: "finished", outcome: { ...last, note } } : { is: "choosing", note });
      return;
    }
    const { answer } = result;
    const now = "changed" in answer ? answer.changed : [];
    const undo = "undo" in answer && answer.undo;
    setPhase({
      is: "finished",
      outcome: {
        done: (last?.done ?? 0) + answer.done,
        failed: answer.failed,
        left: Math.max(0, count - answer.done - answer.failed.length),
        isStopped: signal.aborted,
        changed: [...(last?.changed ?? []), ...now],
        rest: entries.filter((entry) => !now.includes(entry)),
        undos: [...(undo ? [undo] : []), ...(last?.undos ?? [])],
      },
    });
  }

  async function submit() {
    if (rows.some((row) => !isReady(row))) {
      wants.current = "wrong";
      return setPhase({ is: "choosing", wrong: true });
    }
    if (!isAll && changed.length === 0) {
      return setPhase({ is: "choosing", note: labels.nothingToDo });
    }
    if (!isAll && !onCount) return run(changed, changed.length);
    // The number may be old by now. More than somebody has read is changed only when they press again.
    const control = new AbortController();
    counting.current = control;
    setPhase({ is: "choosing", isCounting: true });
    const result = await askCount(control.signal);
    if (control.signal.aborted) return;
    if (!result.ok) return setPhase({ is: "choosing", note: result.note });
    const { changed: fresh } = result.answer;
    setTallied({ asked, tally: result.answer });
    if (fresh === 0) return setPhase({ is: "choosing", note: labels.nothingToDo });
    if (count !== undefined && fresh <= count) return run(changed, fresh);
    const before = count === undefined ? undefined : number.format(count);
    setPhase({ is: "choosing", note: labels.askAgain(number.format(fresh), before) });
  }

  /** For all that match your server gave a way back with each try, the last one first here. */
  const canUndo = ({ undos }: Result) => (isAll ? undos.length > 0 : onUndo !== null);
  async function putBack({ undos, changed }: Result): Promise<number | Refused> {
    if (!isAll) {
      const answer = await onUndo?.(
        changed.map(({ record, after }) => ({ id: record.id, before: record.values, after })),
      );
      if (!answer || "ok" in answer) return answer ?? 0;
      const ids = new Set(answer);
      return changed.filter(({ record }) => ids.has(record.id)).length;
    }
    let back = 0;
    for (const one of undos) {
      const answer = await one();
      if (typeof answer !== "number") return answer;
      back += answer;
    }
    return back;
  }
  async function undo(outcome: Result) {
    setPhase({ is: "finished", outcome: { ...outcome, note: null }, busy: true });
    const result = await heard(() => putBack(outcome), labels.undoFailed);
    if (!result.ok) {
      setPhase({ is: "finished", outcome: { ...outcome, note: result.note } });
      return;
    }
    wants.current = "heading";
    const back = result.answer;
    const undone = { back, later: Math.max(0, outcome.done - back) };
    setPhase({ is: "finished", outcome: { ...outcome, note: null, undone } });
  }

  const isFinished = phase.is === "finished";
  const standing =
    count !== undefined
      ? labels.count(number.format(count), number.format(tally?.all ?? all?.count ?? taken.length))
      : tally === null
        ? labels.notCounted
        : labels.counting;
  const canAdd = freeFor({ ...empty, key: -1 }).length > 0 && rows.length < fields.length + 1;

  const dialog = (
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
              const { rest, failed, left } = phase.outcome;
              void run(rest, failed.length + left, phase.outcome);
            }}
            onUndo={canUndo(phase.outcome) ? () => void undo(phase.outcome) : null}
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
                <fieldset
                  disabled={isRunning || isCounting}
                  className="flex min-w-0 flex-col gap-3"
                >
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
                        // Of a few it would say what all of them have.
                        records={isAll ? noRecords : taken}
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
                <ChangeLook
                  plan={seen}
                  tally={tally ?? null}
                  matching={all?.count}
                  fields={changedFields}
                  labels={labels}
                  locale={locale}
                />
              </div>
            </ResponsiveDialogBody>
            <ResponsiveDialogFooter className="flex-row flex-wrap items-center max-sm:[&>button]:flex-1">
              {phase.is === "running" ? (
                <>
                  <Progress
                    value={phase.done}
                    max={phase.count}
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
                      {ready.length > 0 && standing}
                    </p>
                    <InlineMessage tone="error" live="assertive">
                      {phase.note}
                    </InlineMessage>
                  </div>
                  <Button variant="outline" onClick={() => change(false)}>
                    {labels.cancel}
                  </Button>
                  <Button ref={main} loading={isCounting} onClick={() => void submit()}>
                    {labels.submit}
                  </Button>
                </>
              )}
            </ResponsiveDialogFooter>
          </>
        )}
      </ResponsiveDialogContent>
    </ResponsiveDialog>
  );
  if (givenOpen !== undefined) return dialog;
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
      {dialog}
    </div>
  );
}

interface Told extends Pick<Outcome, "done" | "failed"> {
  changed: readonly Entry[];
}

/** What your server said of the picked records, with their names. What it was not asked for is left out. */
function toldOf({ done, failed }: BulkAnswer, entries: readonly Entry[]): Told {
  const reasons = new Map(failed.map(({ id, reason }) => [id, reason]));
  const isDone = new Set(done);
  // One that is in both lists isn't changed as it should be, and counts once.
  const changed = entries.filter(({ record: { id } }) => isDone.has(id) && !reasons.has(id));
  return {
    done: changed.length,
    failed: entries.flatMap(({ record: { id, name } }) => {
      const reason = reasons.get(id);
      return reason === undefined ? [] : [{ id, name, reason }];
    }),
    changed,
  };
}
