import { cn } from "cn";
import { Button, ConfirmDialog, IconButton, Spinner, useAnnounce } from "glowyx-ui";
import { CircleAlertIcon, CircleCheckIcon, XIcon } from "lucide-react";
import { type RefObject, useEffect, useRef, useState } from "react";
import type {
  ListChange,
  ListQuery,
  ListServer,
  Outcome,
  labels as ourLabels,
  states as ourStates,
  Refused,
  Target,
} from "./table-screen-data";

/** From so many rows on it asks before it does anything. Fewer are put back with Undo. */
const ASK_FROM = 26;
/** So many reasons stand there. The rows of the others stay ticked, too. */
const REASONS = 3;

type Phase =
  | { at: "counting" | "undoing" | "silent" }
  | { at: "working"; count: number }
  | { at: "refused"; text: string }
  | { at: "done" | "undone"; change: ListChange; outcome: Outcome };

interface Question {
  target: Target;
  count: number;
  /** How many there were when they were ticked, if that is another number. */
  before?: number;
  change: ListChange;
}

/** A no that a server returns is as good as one that it throws: to take it for a yes would be a lie. */
function heard<Answer>(answer: Answer | Refused, otherwise: string): Answer {
  if (typeof answer !== "object" || answer === null || !("ok" in answer)) return answer as Answer;
  if (answer.ok === false) throw new Error((answer as Refused).message || otherwise);
  return answer as Answer;
}

/** What an error of yours says. One of the browser's says only that no answer came. */
const sayOf = (error: unknown) =>
  error instanceof Error && error.name === "Error" && error.message ? error.message : undefined;

/** Changes some rows or all that match: asks where it has to, says what became of it, and takes it back. */
export function useChange({
  server,
  isStill,
  onSettled,
  notCounted,
  noneLeft,
  refused,
}: {
  server: ListServer;
  /** Whether the list still shows this query. */
  isStill: (query: Pick<ListQuery, "search" | "filters">) => boolean;
  /** Something was changed, or it isn't known: the list has to be loaded again. */
  onSettled: (target?: Target, outcome?: Outcome) => void;
  notCounted: string;
  noneLeft: string;
  /** For a no without a reason. */
  refused: string;
}) {
  const [phase, setPhase] = useState<Phase>();
  const [question, setQuestion] = useState<Question>();
  const isBusy = phase?.at === "counting" || phase?.at === "working" || phase?.at === "undoing";

  function fail(error: unknown) {
    const text = sayOf(error);
    setPhase(text ? { at: "refused", text } : { at: "silent" });
    onSettled();
  }

  async function run({ target, count, change }: Question) {
    if (!server.change) return;
    setPhase({ at: "working", count });
    try {
      const outcome = heard(await server.change(target, change), refused);
      setPhase({ at: "done", change, outcome });
      onSettled(target, outcome);
    } catch (error) {
      fail(error);
    }
  }

  async function start(target: Target, change: ListChange) {
    if (isBusy) return;
    if ("ids" in target) {
      const asked = { target, count: target.ids.length, change };
      if (asked.count >= ASK_FROM) setQuestion(asked);
      else await run(asked);
      return;
    }
    // The number on the page may be old: what is agreed to is the one of this moment.
    setPhase({ at: "counting" });
    const query = { ...target.query, sort: [], page: 1, pageSize: 1 };
    try {
      const { count } = await server.find(query, { signal: new AbortController().signal });
      if (count === 0) {
        setPhase({ at: "refused", text: noneLeft });
        onSettled();
        return;
      }
      setPhase(undefined);
      if (!isStill(target.query)) return;
      const before = target.count === count ? {} : { before: target.count };
      setQuestion({ target: { ...target, count }, count, ...before, change });
    } catch {
      setPhase({ at: "refused", text: notCounted });
    }
  }

  async function undo() {
    if (phase?.at !== "done" || !phase.outcome.undo) return;
    const { change } = phase;
    const { undo } = phase.outcome;
    setPhase({ at: "undoing" });
    try {
      const undone = heard(await undo(), refused);
      setPhase({ at: "undone", change, outcome: undone });
      onSettled();
    } catch (error) {
      fail(error);
    }
  }

  return {
    phase,
    isBusy,
    start,
    undo,
    dismiss: () => setPhase(undefined),
    question,
    answer(isYes: boolean) {
      if (isYes && question) void run(question);
      setQuestion(undefined);
    },
  };
}

type Model = ReturnType<typeof useChange>;

export interface ChangeProps {
  change: Model;
  labels: typeof ourLabels;
  states: typeof ourStates;
  write: (count: number) => string;
}

/** Asks before many rows are changed. */
export function ChangeQuestion({ change: model, labels, states, write }: ChangeProps) {
  // Stays while the dialog fades.
  const [last, setLast] = useState(model.question);
  if (model.question && model.question !== last) setLast(model.question);
  if (!last) return null;
  const { change, count, before, target } = last;
  const { ask } = labels;
  const isOne = count === 1;
  const isDelete = change.kind === "delete";
  return (
    <ConfirmDialog
      open={model.question !== undefined}
      onOpenChange={(open) => {
        if (!open) model.answer(false);
      }}
      title={
        change.kind === "delete"
          ? ask.delete(write(count), isOne)
          : ask.mark(write(count), states[change.state].label, isOne)
      }
      description={[
        "query" in target &&
          ask.all(write(count), before === undefined ? undefined : write(before)),
        ask.undo,
      ]
        .filter(Boolean)
        .join(" ")}
      action={isDelete ? labels.delete : labels.mark}
      cancel={ask.cancel}
      variant={isDelete ? "destructive" : "default"}
      onConfirm={() => model.answer(true)}
      labels={{ failed: labels.silent }}
    />
  );
}

/**
 * What a change is doing and what became of it, with Undo. It stays until somebody closes it or begins
 * another change, for nobody can say how long somebody takes to notice.
 */
export function ChangeStrip({
  change: model,
  labels,
  states,
  write,
  list,
  note,
}: ChangeProps & {
  list: RefObject<HTMLElement | null>;
  /** Stands below what became of it. */
  note?: string | undefined;
}) {
  const { phase, isBusy } = model;
  const box = useRef<HTMLDivElement>(null);
  const { announce, region } = useAnnounce();
  const text = phase && wordsFor(phase, { labels, states, write });

  useEffect(() => {
    if (text) announce(text);
  }, [announce, text]);

  // The row whose menu had the focus may be gone, and then the focus is nowhere.
  const isOver = phase !== undefined && !isBusy;
  useEffect(() => {
    if (!isOver) return;
    const search = new MutationObserver(() => {
      if (document.activeElement === document.body) box.current?.focus();
    });
    if (list.current) search.observe(list.current, { childList: true, subtree: true });
    return () => search.disconnect();
  }, [isOver, list]);

  const failed = (phase && "outcome" in phase && phase.outcome.failed) || [];
  const isGood = phase && "outcome" in phase && failed.length === 0;
  const Icon = isGood ? CircleCheckIcon : CircleAlertIcon;
  return (
    <>
      {region}
      {phase && (
        <div
          ref={box}
          tabIndex={-1}
          data-slot="table-screen-strip"
          className="pointer-events-auto flex max-w-full items-start gap-3 rounded-lg border border-border bg-popover p-2 ps-3 text-popover-foreground text-sm shadow-lg focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring print:hidden"
        >
          <span className="flex h-8 items-center" aria-hidden="true">
            {isBusy ? (
              <Spinner />
            ) : (
              <Icon className={cn("size-4", isGood ? "text-success" : "text-destructive")} />
            )}
          </span>
          <div className="min-w-0 flex-1 py-1.5">
            <p className="wrap-anywhere leading-5">{text}</p>
            {note && phase.at === "done" && (
              <p className="mt-1 text-muted-foreground leading-5">{note}</p>
            )}
            {failed.length > 0 && (
              <ul className="mt-1 text-muted-foreground leading-5">
                {failed.slice(0, REASONS).map(({ id, reason }) => (
                  <li key={id} className="wrap-anywhere">
                    {labels.reason(id, reason)}
                  </li>
                ))}
                {failed.length > REASONS && (
                  <li>{labels.moreReasons(write(failed.length - REASONS))}</li>
                )}
              </ul>
            )}
          </div>
          {phase.at === "done" && phase.outcome.undo && phase.outcome.done > 0 && (
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                // The button goes with the press.
                box.current?.focus();
                void model.undo();
              }}
            >
              {labels.undo}
            </Button>
          )}
          {!isBusy && (
            <IconButton
              size="sm"
              variant="ghost"
              label={labels.dismiss}
              onClick={() => {
                list.current?.focus();
                model.dismiss();
              }}
            >
              <XIcon />
            </IconButton>
          )}
        </div>
      )}
    </>
  );
}

function wordsFor(
  phase: Phase,
  { labels, states, write }: Pick<ChangeProps, "labels" | "states" | "write">,
): string {
  switch (phase.at) {
    case "counting":
      return labels.counting;
    case "undoing":
      return labels.undoing;
    case "silent":
      return labels.silent;
    case "refused":
      return phase.text;
    case "working":
      return labels.working(write(phase.count), phase.count === 1);
    default: {
      const { change, outcome, at } = phase;
      const { done, failed = [] } = outcome;
      const [count, isOne] = [write(done), done === 1] as const;
      return [
        // Of nothing at all it says only why.
        (done > 0 || failed.length === 0) &&
          (at === "undone"
            ? labels.undone(count, isOne)
            : change.kind === "delete"
              ? labels.deleted(count, isOne)
              : labels.marked(count, states[change.state].label, isOne)),
        failed.length > 0 && labels.notDone(write(failed.length), failed.length === 1),
      ]
        .filter(Boolean)
        .join(". ");
    }
  }
}
