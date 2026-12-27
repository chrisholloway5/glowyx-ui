"use client";

import { cn } from "cn";
import { Button, InlineMessage, useSteadyPending } from "glowyx-ui";
import { PencilLineIcon } from "lucide-react";
import {
  type ComponentPropsWithoutRef,
  type ReactNode,
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
} from "react";
import { flushSync } from "react-dom";
import type { Refused } from "./bulk-change-answer";
import type { Tally } from "./bulk-change-apply";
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
import type { ChangePanel } from "./bulk-change-panel";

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
  /**
   * Those that could not be, with why. What is in neither list was not reached. Name one in both when it may be
   * changed: it is tried again, and Undo asks for it too.
   */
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
  /**
   * Puts the old values back where the new ones still stand, and answers with how many have them again, also when it
   * is asked twice. Without it there is no Undo.
   */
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
   * Puts the old values back where the new ones still stand, and answers with the ids of all that have them again,
   * also when it is asked twice. Without it there is no Undo.
   */
  onUndo?: ((done: readonly Done[]) => Promise<readonly string[] | Refused>) | null;
  /** With it your page has a button of its own, and this draws the dialog alone. */
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  labels?: Partial<typeof ourLabels>;
  locale?: string;
}

/** Changes some fields of many records at once, and shows before what that makes of each of them. */
export function BulkChange({
  title = text.title,
  summary = text.summary,
  records = ourRecords,
  matching,
  onCount,
  fields = ourFields,
  onChange,
  onUndo,
  open: givenOpen,
  onOpenChange,
  labels: ownLabels,
  locale = ourLocale,
  className,
  ...props
}: BulkChangeProps) {
  const labels = { ...ourLabels, ...ownLabels };
  /** The page has the button. */
  const isAlone = givenOpen !== undefined;
  const [ownOpen, setOwnOpen] = useState(false);
  const [isLost, setLost] = useState(false);
  const open = givenOpen ?? ownOpen;
  const lostId = useId();
  const opener = useRef<HTMLButtonElement>(null);
  const late = useLateDialog(open && !isLost, () => {
    setLost(true);
    // A page that hears of closing may take this away, and with it the words that say why nothing came.
    if (!isAlone) change(false);
  });
  if (isLost && givenOpen === false) setLost(false);

  useEffect(() => {
    // The dialog would have taken the focus. What stands there in its place does.
    if (isAlone && isLost) opener.current?.focus();
  }, [isAlone, isLost]);

  function change(next: boolean) {
    if (next) setLost(false);
    setOwnOpen(next);
    onOpenChange?.(next);
  }

  const dialog = late.Dialog && (
    <late.Dialog
      {...{ title, records, matching, onCount, fields, onChange, onUndo, labels, locale }}
      open={open && late.isReady}
      onOpenChange={change}
    />
  );
  // Until the dialog is there, a button of its own says that it is on its way, or tries again.
  if (isAlone && (dialog || !open || !(isLost || late.isSlow))) return dialog;
  return (
    <div
      {...props}
      className={cn(
        "flex w-full min-w-0 flex-wrap items-center justify-between gap-x-6 gap-y-3 p-4 text-foreground in-data-[slot=dashboard]:p-0",
        className,
      )}
    >
      {!isAlone && summary && <p className="wrap-anywhere min-w-0 text-sm">{summary}</p>}
      <Button
        ref={opener}
        variant="outline"
        disabled={!isAlone && records.length === 0}
        loading={late.isSlow}
        aria-haspopup="dialog"
        aria-describedby={isAlone && isLost ? lostId : undefined}
        onPointerEnter={late.fetch}
        onFocus={late.fetch}
        onClick={(event) => {
          // Safari doesn't focus what is pressed, and the dialog gives the focus back to what had it.
          event.currentTarget.focus();
          change(true);
        }}
      >
        <PencilLineIcon aria-hidden="true" />
        {labels.open}
      </Button>
      <InlineMessage id={lostId} tone="error" live="polite" className="basis-full">
        {isLost && !dialog && labels.lost}
      </InlineMessage>
      {dialog}
    </div>
  );
}

/**
 * Most visits end without the dialog, so it is fetched when somebody is about to open it. It stays there once it
 * has come, and so does what was chosen in it.
 */
function useLateDialog(isWanted: boolean, onLost: () => void) {
  const [Dialog, setDialog] = useState<typeof ChangePanel | null>(null);
  const [isReady, setReady] = useState(false);
  const isSlow = useSteadyPending(isWanted && !Dialog);
  const fetched = useRef<Promise<typeof import("./bulk-change-panel")>>(undefined);
  const fetch = useCallback(() => {
    if (!fetched.current) {
      fetched.current = import("./bulk-change-panel");
      // As without a network. The next press tries again.
      fetched.current.catch(() => {
        fetched.current = undefined;
      });
    }
    return fetched.current;
  }, []);

  const lost = useRef(onLost);
  useEffect(() => {
    lost.current = onLost;
  });
  useEffect(() => {
    if (!isWanted || Dialog) return;
    let isGone = false;
    fetch().then(
      (loaded) => {
        if (isGone) return;
        // It is there closed for a moment, so that it slides in the first time as well.
        flushSync(() => setDialog(() => loaded.ChangePanel));
        setReady(true);
      },
      () => {
        if (!isGone) lost.current();
      },
    );
    return () => {
      isGone = true;
    };
  }, [isWanted, Dialog, fetch]);
  return { Dialog, isReady, isSlow, fetch };
}
