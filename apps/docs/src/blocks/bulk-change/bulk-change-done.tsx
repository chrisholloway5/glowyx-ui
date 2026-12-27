import {
  Button,
  InlineMessage,
  ResponsiveDialogBody,
  ResponsiveDialogFooter,
  Result,
  ResultDescription,
  ResultIcon,
  ResultTitle,
} from "glowyx-ui";
import type { KeyboardEvent, MouseEvent, Ref } from "react";
import type { Entry } from "./bulk-change-apply";
import type { labels as ourLabels } from "./bulk-change-data";

/**
 * For the buttons that take each other's place: a double click, or a key that is held, is one press. What the
 * first one has brought, such as another number to agree to, hasn't been read by then.
 */
export const onePress = {
  onClickCapture(event: MouseEvent) {
    if (event.detail > 1) event.stopPropagation();
  },
  onKeyDown(event: KeyboardEvent) {
    if (event.repeat && event.key === "Enter") event.preventDefault();
  },
};

export interface Outcome {
  done: number;
  /** Those that your server has refused, with why. */
  failed: readonly { id: string; name: string; reason: string }[];
  /** Those that may be changed, at least in part, and aren't among `done`. */
  maybe: readonly Entry[];
  /** How many weren't reached. */
  left: number;
  /** Whether that is because somebody has pressed Stop. */
  isStopped: boolean;
  /** After Undo: how many have their old values again, and how many were left alone. */
  undone?: { back: number; later: number };
  /** What went wrong with the last thing that was tried here. */
  note?: string | null;
}

export interface ChangeDoneProps {
  outcome: Outcome;
  /** Whether more may be changed than `done` says, because an answer was lost. */
  unclear: boolean;
  busy: boolean;
  /** Goes on with those that aren't changed yet. Null once some of the others are as before again. */
  onRest: (() => void) | null;
  /** Without it nothing can be undone. */
  onUndo: (() => void) | null;
  onClose: () => void;
  heading: Ref<HTMLElement>;
  labels: typeof ourLabels;
  locale: string;
  sampleNote: string | null;
}

/** What has become of it: how many are changed, which aren't and why, and the ways on from here. */
export function ChangeDone(props: ChangeDoneProps) {
  const { outcome, unclear, busy, onRest, onUndo, onClose, heading, labels, locale, sampleNote } =
    props;
  const { done, failed, maybe, left, isStopped, undone, note } = outcome;
  const written = (count: number) => new Intl.NumberFormat(locale).format(count);
  const rest = failed.length + left;
  const isWhole = rest === 0;
  const ofLeft = isStopped ? labels.stopped : labels.notReached;

  return (
    <>
      <ResponsiveDialogBody className="flex flex-col gap-4">
        <Result
          size="md"
          // The title says it already.
          statusLabel={null}
          status={undone ? "info" : isWhole ? "success" : done > 0 ? "warning" : "error"}
        >
          <ResultIcon />
          <ResultTitle ref={heading} tabIndex={-1} render={<p />}>
            {undone
              ? labels.undone(undone.back, written(undone.back))
              : done === 0
                ? unclear
                  ? labels.unclear
                  : labels.noneDone
                : isWhole
                  ? labels.done(done, written(done))
                  : labels.partly(written(done), written(done + rest))}
          </ResultTitle>
          <ResultDescription>
            {undone && undone.later > 0 && labels.later(undone.later, written(undone.later))}
            {!undone && left > 0 && ofLeft(left, written(left))}
            {sampleNote && ` ${sampleNote}`}
          </ResultDescription>
        </Result>
        {!undone && failed.length > 0 && (
          <div className="flex flex-col gap-2 rounded-lg border border-border p-4 text-sm">
            <p className="font-medium">{labels.notDone(failed.length, written(failed.length))}</p>
            <ul className="flex max-h-56 list-none flex-col gap-1 overflow-y-auto text-muted-foreground">
              {failed.map(({ id, name, reason }) => (
                <li key={id} className="wrap-anywhere">
                  <span className="text-foreground">{name}</span>: {reason}
                </li>
              ))}
            </ul>
          </div>
        )}
      </ResponsiveDialogBody>
      <ResponsiveDialogFooter
        {...onePress}
        className="flex-row flex-wrap items-center max-sm:[&>button]:flex-1"
      >
        <InlineMessage
          tone="error"
          live="assertive"
          className="me-auto min-w-0 grow basis-48 empty:basis-0 max-sm:not-empty:basis-full"
        >
          {note}
        </InlineMessage>
        {!undone && done + maybe.length > 0 && onUndo && (
          <Button variant="outline" loading={busy} onClick={onUndo}>
            {labels.undo}
          </Button>
        )}
        {!undone && !isWhole && onRest && (
          <Button variant="outline" disabled={busy} onClick={onRest}>
            {failed.length > 0 ? labels.retry(written(rest)) : labels.goOn(written(rest))}
          </Button>
        )}
        <Button disabled={busy} onClick={onClose}>
          {labels.close}
        </Button>
      </ResponsiveDialogFooter>
    </>
  );
}
