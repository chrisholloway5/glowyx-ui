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
import type { Ref } from "react";
import type { Entry } from "./bulk-change-apply";
import type { labels as ourLabels } from "./bulk-change-data";

export interface Outcome {
  done: readonly Entry[];
  /** Those that your server has refused, with why. */
  failed: readonly { entry: Entry; reason: string }[];
  /** Those that weren't reached. */
  left: readonly Entry[];
  /** Whether that is because somebody has pressed Stop. */
  isStopped: boolean;
  /** After Undo: how many have their old values again, and how many were left alone. */
  undone?: { back: number; later: number };
  /** What went wrong with the last thing that was tried here. */
  note?: string | null;
}

export interface ChangeDoneProps {
  outcome: Outcome;
  busy: boolean;
  /** Goes on with those that aren't changed yet. */
  onRest: () => void;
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
  const { outcome, busy, onRest, onUndo, onClose, heading, labels, locale, sampleNote } = props;
  const { done, failed, left, isStopped, undone, note } = outcome;
  const written = (count: number) => new Intl.NumberFormat(locale).format(count);
  const rest = failed.length + left.length;
  const isWhole = rest === 0;
  const ofLeft = isStopped ? labels.stopped : labels.notReached;

  return (
    <>
      <ResponsiveDialogBody className="flex flex-col gap-4">
        <Result
          size="md"
          // The title says it already.
          statusLabel={null}
          status={undone ? "info" : isWhole ? "success" : done.length > 0 ? "warning" : "error"}
        >
          <ResultIcon />
          <ResultTitle ref={heading} tabIndex={-1} render={<p />}>
            {undone
              ? labels.undone(undone.back, written(undone.back))
              : done.length === 0
                ? labels.noneDone
                : isWhole
                  ? labels.done(done.length, written(done.length))
                  : labels.partly(written(done.length), written(done.length + rest))}
          </ResultTitle>
          <ResultDescription>
            {undone && undone.later > 0 && labels.later(undone.later, written(undone.later))}
            {!undone && left.length > 0 && ofLeft(left.length, written(left.length))}
            {sampleNote && ` ${sampleNote}`}
          </ResultDescription>
        </Result>
        {!undone && failed.length > 0 && (
          <div className="flex flex-col gap-2 rounded-lg border border-border p-4 text-sm">
            <p className="font-medium">{labels.notDone(failed.length, written(failed.length))}</p>
            <ul className="flex max-h-56 list-none flex-col gap-1 overflow-y-auto text-muted-foreground">
              {failed.map(({ entry, reason }) => (
                <li key={entry.record.id} className="wrap-anywhere">
                  <span className="text-foreground">{entry.record.name}</span>: {reason}
                </li>
              ))}
            </ul>
          </div>
        )}
      </ResponsiveDialogBody>
      <ResponsiveDialogFooter className="flex-row flex-wrap items-center max-sm:[&>button]:flex-1">
        <InlineMessage
          tone="error"
          live="assertive"
          className="me-auto min-w-0 grow basis-48 empty:basis-0 max-sm:not-empty:basis-full"
        >
          {note}
        </InlineMessage>
        {!undone && done.length > 0 && onUndo && (
          <Button variant="outline" loading={busy} onClick={onUndo}>
            {labels.undo}
          </Button>
        )}
        {!undone && !isWhole && (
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
