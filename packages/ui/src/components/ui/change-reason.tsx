"use client";

import { cn } from "cn";
import {
  type ComponentPropsWithoutRef,
  type FormEvent,
  forwardRef,
  type MutableRefObject,
  type ReactElement,
  type ReactNode,
  type RefObject,
  useEffect,
  useId,
  useRef,
  useState,
} from "react";
import { Alert, AlertDescription } from "./alert.js";
import { Button } from "./button.js";
import {
  Dialog,
  DialogContent,
  type DialogContentProps,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  type DialogProps,
  DialogTitle,
  DialogTrigger,
} from "./dialog.js";
import { type OpenDialogOptions, openDialog } from "./dialog-host.js";
import { RadioGroup, RadioGroupItem } from "./radio-group.js";
import { ScrollBox } from "./scroll-box.js";
import { Textarea } from "./textarea.js";

/** The words of the dialog. */
export interface ChangeReasonLabels {
  /** Default "Why are you changing this?". */
  title: string;
  /** Default "empty". */
  empty: string;
  /** Default "Before". */
  before: string;
  /** Default "After". */
  after: string;
  /** The name of the ready reasons. Default "Reason". */
  reasons: string;
  /** The field for one's own words. Default "In your own words". */
  text: string;
  /** Default "Choose a reason." */
  reasonMissing: string;
  /** Default "Write why." */
  textMissing: string;
  /** Default "Write at least 10 characters." */
  tooShort: (count: number) => string;
  /** Default "Use the last reason". */
  last: string;
  /** Default "Save with this reason". */
  save: string;
  /** Default "Cancel". */
  cancel: string;
  /** When the server gives no words. Default "That didn’t work. Try again." */
  failed: string;
}

export const changeReasonLabels: ChangeReasonLabels = {
  title: "Why are you changing this?",
  empty: "empty",
  before: "Before",
  after: "After",
  reasons: "Reason",
  text: "In your own words",
  reasonMissing: "Choose a reason.",
  textMissing: "Write why.",
  tooShort: (count) => `Write at least ${count} characters.`,
  last: "Use the last reason",
  save: "Save with this reason",
  cancel: "Cancel",
  failed: "That didn’t work. Try again.",
};

/** What was said. `reason` is the id of a ready one. */
export interface ChangeReason {
  reason?: string | undefined;
  text: string;
}

export interface ChangeReasonChange {
  label: string;
  before?: ReactNode | undefined;
  after?: ReactNode | undefined;
}

interface QuestionOptions {
  /** What changes: each field with its old and its new value. */
  changes: readonly ChangeReasonChange[];
  /** Ready reasons. One with `needsText` wants words too. Default none: words are then required. */
  reasons?: readonly { id: string; label: string; needsText?: boolean | undefined }[] | undefined;
  /** The fewest characters of required words. Default `0`. */
  minLength?: number | undefined;
  /** The reason given last time, which a button brings back. Default none. */
  lastReason?: ChangeReason | undefined;
  /** The question, which names the dialog. Default "Why are you changing this?". */
  title?: ReactNode | undefined;
  /** More about it, read after the title. Default none. */
  description?: ReactNode | undefined;
  /** The words, for another language. */
  labels?: Partial<ChangeReasonLabels> | undefined;
}

export interface ChangeReasonDialogOwnProps extends QuestionOptions {
  /**
   * Saves it. A promise keeps the button busy; if it rejects, its message shows and the words stay.
   * Default none.
   */
  onConfirm?: ((reason: ChangeReason) => unknown) | undefined;
  /** What opens it, such as a Button. Leave it out when you control `open`. Default none. */
  children?: ReactElement | undefined;
}

type RootProps = Pick<
  DialogProps,
  "open" | "defaultOpen" | "onOpenChange" | "onOpenChangeComplete"
>;

export type ChangeReasonDialogProps = ChangeReasonDialogOwnProps &
  RootProps &
  Omit<DialogContentProps, keyof ChangeReasonDialogOwnProps>;

type Actions = NonNullable<
  NonNullable<ComponentPropsWithoutRef<typeof Dialog>["actionsRef"]>["current"]
>;

/**
 * Asks why, before a change counts: the field with its old and new value, ready reasons and a field
 * for one's own words. It saves nothing by itself.
 */
export const ChangeReasonDialog = forwardRef<HTMLDivElement, ChangeReasonDialogProps>(
  function ChangeReasonDialog(
    {
      open: openProp,
      defaultOpen = false,
      onOpenChange,
      onOpenChangeComplete,
      children,
      changes,
      reasons,
      minLength,
      lastReason,
      title,
      description,
      labels,
      onConfirm,
      ...props
    },
    ref,
  ) {
    const [ownOpen, setOwnOpen] = useState(defaultOpen);
    const open = openProp ?? ownOpen;
    const actions = useRef<Actions | null>(null);
    const form = useRef<HTMLFormElement>(null);
    /** Set while the answer is on its way: one for each time it is sent. */
    const work = useRef<object | null>(null);
    // Each opening starts anew, also one that comes while the last is still fading.
    const [opening, setOpening] = useState({ open, count: 0 });
    if (opening.open !== open) setOpening({ open, count: opening.count + (open ? 1 : 0) });

    // Closed or gone while the answer was on its way: it is about an opening that is over.
    // biome-ignore lint/correctness/useExhaustiveDependencies: closing it ends what the opening began
    useEffect(
      () => () => {
        work.current = null;
      },
      [open],
    );

    return (
      <Dialog
        open={open}
        actionsRef={actions}
        onOpenChange={(next, details) => {
          // Closing it now would look as if that had been stopped.
          if (!next && work.current) {
            details.cancel();
            return;
          }
          onOpenChange?.(next, details);
          if (!details.isCanceled) setOwnOpen(next);
        }}
        onOpenChangeComplete={onOpenChangeComplete}
      >
        {children && <DialogTrigger render={children} />}
        <DialogContent
          ref={ref}
          initialFocus={() =>
            form.current?.querySelector<HTMLElement>("[role=radio], textarea") ?? true
          }
          {...props}
        >
          <ReasonForm
            key={opening.count}
            {...{ changes, reasons, minLength, lastReason, title, description, labels }}
            {...{ onConfirm, open, work, form }}
            close={() => actions.current?.close()}
          />
        </DialogContent>
      </Dialog>
    );
  },
);

interface ReasonFormProps extends QuestionOptions {
  onConfirm: ((reason: ChangeReason) => unknown) | undefined;
  open: boolean;
  work: MutableRefObject<object | null>;
  form: RefObject<HTMLFormElement | null>;
  close: () => void;
}

const shownValue = (value: ReactNode, empty: string) =>
  value === null || value === undefined || value === "" ? (
    <span data-slot="change-reason-empty" className="text-muted-foreground italic">
      {empty}
    </span>
  ) : (
    <bdi data-slot="change-reason-value">{value}</bdi>
  );

function ReasonForm({
  changes,
  reasons = [],
  minLength = 0,
  lastReason,
  title,
  description,
  labels,
  onConfirm,
  open,
  work,
  form,
  close,
}: ReasonFormProps) {
  const words = { ...changeReasonLabels, ...labels };
  const id = useId();
  const [reason, setReason] = useState<string | null>(null);
  const [text, setText] = useState("");
  const [missing, setMissing] = useState<{ at: "reason" | "text"; message: string } | null>(null);
  const [pending, setPending] = useState(false);
  const [failure, setFailure] = useState<{ message: string; count: number } | null>(null);
  const failures = useRef(0);
  const chosen = reasons.find((each) => each.id === reason);
  const needsText = reasons.length === 0 || (chosen?.needsText ?? false);

  const problem = (): { at: "reason" | "text"; message: string } | null => {
    if (reasons.length > 0 && !chosen) return { at: "reason", message: words.reasonMissing };
    if (!needsText) return null;
    const length = [...text.trim()].length;
    if (length === 0) return { at: "text", message: words.textMissing };
    return length < minLength ? { at: "text", message: words.tooShort(minLength) } : null;
  };

  async function submit(event: FormEvent) {
    event.preventDefault();
    // React hands it on to a form around the trigger, although the dialog isn't in it.
    event.stopPropagation();
    // It can still be pressed while it fades.
    if (!open || work.current) return;
    const wrong = problem();
    setMissing(wrong);
    if (wrong) {
      form.current
        ?.querySelector<HTMLElement>(wrong.at === "reason" ? "[role=radio]" : "textarea")
        ?.focus();
      return;
    }
    setFailure(null);
    const own = {};
    // eslint-disable-next-line -- it is made to be changed, and nothing drawn depends on it
    work.current = own;
    try {
      const result = onConfirm?.({ ...(chosen ? { reason: chosen.id } : {}), text: text.trim() });
      setPending(true);
      await result;
      if (work.current !== own) return;
      work.current = null;
      close();
    } catch (error) {
      if (work.current !== own) return;
      work.current = null;
      failures.current += 1;
      const message = error instanceof Error ? error.message : error;
      setFailure({
        message: typeof message === "string" && message ? message : words.failed,
        count: failures.current,
      });
    } finally {
      setPending(false);
    }
  }

  const errorId = `${id}error`;
  /** What is missing, beside what it is about. */
  const missingAt = (at: "reason" | "text") =>
    missing?.at === at && (
      <p id={errorId} data-slot="change-reason-missing" className="text-destructive text-sm">
        {missing.message}
      </p>
    );
  return (
    <form
      ref={form as RefObject<HTMLFormElement>}
      noValidate
      data-slot="change-reason-form"
      className="contents"
      // eslint-disable-next-line -- it is made to be changed, and nothing drawn depends on it
      onSubmit={submit}
    >
      <DialogHeader>
        <DialogTitle>{title ?? words.title}</DialogTitle>
        {description ? <DialogDescription render={<div />}>{description}</DialogDescription> : null}
      </DialogHeader>
      <ul
        data-slot="change-reason-changes"
        // Safari takes a list without the browser's own numbers for no list.
        // biome-ignore lint/a11y/noRedundantRoles: see above
        role="list"
        className="flex min-w-0 list-none flex-col gap-3 text-sm wrap-anywhere"
      >
        {changes.map((change) => (
          <li key={change.label} data-slot="change-reason-change" className="min-w-0">
            <p data-slot="change-reason-label" className="font-medium">
              {change.label}
            </p>
            {(["before", "after"] as const).map((side) => (
              <div key={side} data-slot="change-reason-side" className="flex min-w-0 gap-2">
                <span data-slot="change-reason-word" className="text-muted-foreground">
                  {words[side]}:
                </span>
                <ScrollBox
                  axis="y"
                  label={`${words[side]}: ${change.label}`}
                  data-slot="change-reason-box"
                  className={cn(
                    "max-h-24 min-w-0 flex-1 whitespace-pre-wrap",
                    side === "after" && "font-medium",
                  )}
                >
                  {shownValue(change[side], words.empty)}
                </ScrollBox>
              </div>
            ))}
          </li>
        ))}
      </ul>
      {reasons.length > 0 && (
        <RadioGroup
          aria-label={words.reasons}
          aria-invalid={missing?.at === "reason" || undefined}
          aria-describedby={missing?.at === "reason" ? errorId : undefined}
          value={reason}
          readOnly={pending}
          onValueChange={(next: string | null) => {
            setReason(next);
            setMissing(null);
          }}
        >
          {reasons.map((each) => (
            <label
              key={each.id}
              data-slot="change-reason-choice"
              className="flex min-h-6 min-w-0 items-start gap-2 text-sm wrap-anywhere"
            >
              <RadioGroupItem value={each.id} className="mt-0.5" />
              <span data-slot="change-reason-name" className="min-w-0">
                {each.label}
              </span>
            </label>
          ))}
        </RadioGroup>
      )}
      {missingAt("reason")}
      <div data-slot="change-reason-field" className="flex min-w-0 flex-col gap-1.5">
        <label htmlFor={`${id}text`} data-slot="change-reason-text-label" className="text-sm">
          {words.text}
        </label>
        <Textarea
          id={`${id}text`}
          autoGrow
          rows={2}
          value={text}
          readOnly={pending}
          aria-required={needsText || undefined}
          aria-invalid={missing?.at === "text" || undefined}
          aria-describedby={missing?.at === "text" ? errorId : undefined}
          onValueChange={(next) => {
            setText(next);
            setMissing(null);
          }}
        />
        {missingAt("text")}
      </div>
      {lastReason && (
        <Button
          type="button"
          variant="link"
          className="h-auto min-h-6 self-start px-0"
          disabled={pending}
          onClick={() => {
            setReason(
              reasons.some((each) => each.id === lastReason.reason)
                ? (lastReason.reason ?? null)
                : null,
            );
            setText(lastReason.text);
            setMissing(null);
          }}
        >
          {words.last}
        </Button>
      )}
      {failure && (
        // A new one each time, so that the same words are read again.
        <Alert key={failure.count} variant="error" size="sm">
          <AlertDescription>{failure.message}</AlertDescription>
        </Alert>
      )}
      <DialogFooter>
        <Button
          type="button"
          variant="outline"
          disabled={pending}
          focusableWhenDisabled
          onClick={close}
        >
          {words.cancel}
        </Button>
        <Button type="submit" loading={pending}>
          {words.save}
        </Button>
      </DialogFooter>
    </form>
  );
}

export interface AskReasonOptions
  extends Omit<ChangeReasonDialogOwnProps, "children">,
    OpenDialogOptions {}

/** One question after the other, so that no two stand on each other. */
let queue: Promise<unknown> = Promise.resolve();
/** The questions with an id that have no answer yet, also those that still wait in the queue. */
const asked = new Map<string, Promise<ChangeReason | null>>();

/**
 * Asks why in one line of code: resolves with the reason once `onConfirm` has gone well, and with
 * `null` when somebody gives up. It never rejects. It needs a `<DialogHost />` in the app.
 */
export function askReason({
  id,
  signal,
  host,
  ...options
}: AskReasonOptions): Promise<ChangeReason | null> {
  const key = id === undefined ? "" : `${host ?? "default"} ${id}`;
  const same = asked.get(key);
  if (same) return same;
  const answer = queue.then(async (): Promise<ChangeReason | null> => {
    const { onConfirm, ...question } = options;
    let said: ChangeReason | null = null;
    await openDialog<true>(
      ({ close, ...dialog }) => (
        <ChangeReasonDialog
          {...question}
          {...dialog}
          onConfirm={async (reason) => {
            await onConfirm?.(reason);
            said = reason;
            close(true);
          }}
        />
      ),
      { id, signal, host },
    );
    return said;
  });
  const forget = () => {
    if (key) asked.delete(key);
  };
  if (key) asked.set(key, answer);
  queue = answer.then(forget, forget);
  return answer;
}
