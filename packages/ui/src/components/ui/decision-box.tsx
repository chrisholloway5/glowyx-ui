"use client";

import { cn } from "cn";
import {
  cloneElement,
  type ForwardedRef,
  forwardRef,
  isValidElement,
  type KeyboardEvent,
  type ReactElement,
  type ReactNode,
  useEffect,
  useId,
  useRef,
  useState,
} from "react";
import { useAnnounce } from "../../hooks/use-announce.js";
import { useAsyncAction } from "../../hooks/use-async-action.js";
import { useMergedRefs } from "../../hooks/use-merged-refs.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { Button } from "./button.js";
import { ChoiceChip, ChoiceChips } from "./choice-chips.js";
import { Textarea } from "./textarea.js";

/** What one person says. */
export type Decision = "yes" | "no" | "back";

/** What goes with it. */
export interface DecisionAnswer {
  /** The id of the ready reason that was chosen. */
  reason?: string | undefined;
  /** What was written, `""` for nothing. */
  note: string;
}

/** The words of a DecisionBox. */
export interface DecisionBoxLabels {
  /** Default "Approve". */
  yes: string;
  /** Default "Refuse". */
  no: string;
  /** Default "Send back". */
  back: string;
  /** Default "Hand over". */
  handOver: string;
  /** The name of a button. Default "Approve the holiday of Ana". */
  action: (word: string, subject: string) => string;
  /** The name of the whole. Default "Decision on the holiday of Ana". */
  group: (subject: string) => string;
  /** Default "Add a note". */
  addNote: string;
  /** The field for one's own words. Default "Note". */
  note: string;
  /** The field once a reason is wanted. Default "Reason". */
  reason: string;
  /** The name of the ready reasons. Default "Ready reasons". */
  readyReasons: string;
  /** Default "Choose a reason or write one." */
  reasonMissing: string;
  /** Default "Hand over to". */
  person: string;
  /** Default "Choose a person." */
  personMissing: string;
  /** The button that sends what is open. Default "Send". */
  send: string;
  /** Default "Cancel". */
  cancel: string;
  /** What stands once it is done. Default "You approved the holiday of Ana". */
  decided: (decision: Decision | "hand", subject: string) => string;
  /** When the server gives no words. Default "That didn’t work. Try again." */
  failed: string;
}

export const decisionBoxLabels: DecisionBoxLabels = {
  yes: "Approve",
  no: "Refuse",
  back: "Send back",
  handOver: "Hand over",
  action: (word, subject) => `${word} ${subject}`,
  group: (subject) => `Decision on ${subject}`,
  addNote: "Add a note",
  note: "Note",
  reason: "Reason",
  readyReasons: "Ready reasons",
  reasonMissing: "Choose a reason or write one.",
  person: "Hand over to",
  personMissing: "Choose a person.",
  send: "Send",
  cancel: "Cancel",
  decided: (decision, subject) =>
    decision === "yes"
      ? `You approved ${subject}`
      : decision === "no"
        ? `You refused ${subject}`
        : decision === "back"
          ? `You sent back ${subject}`
          : `You handed over ${subject}`,
  failed: "That didn’t work. Try again.",
};

export interface DecisionBoxOwnProps {
  /** What is decided, such as "the holiday of Ana". It names the buttons and is said. */
  subject: string;
  /** Runs with the decision. A promise keeps the buttons busy; a rejected one shows its words. Default none. */
  onDecide?: ((decision: Decision, answer: DecisionAnswer) => unknown) | undefined;
  /** Which buttons there are. Default `["yes", "no", "back"]`. */
  decisions?: readonly Decision[] | undefined;
  /** Which of them want a reason. Default `["no", "back"]`. */
  reasonNeeded?: readonly Decision[] | undefined;
  /** Ready reasons, shown as chips where a reason is wanted. Default none. */
  reasons?: readonly { id: string; label: string }[] | undefined;
  /** Gives the matter to somebody else. It shows "Hand over" when `people` is given too. Default none. */
  onHandOver?: ((personId: string, note: string) => unknown) | undefined;
  /**
   * A control to choose a person, such as a Select: its `onValueChange` gives the person's id, or an
   * item with an `id` or a `value`. Default none.
   */
  people?: ReactNode | undefined;
  /** Why this person can't decide, written beside the buttons, which rest then. Default none. */
  disabledReason?: ReactNode | undefined;
  /** The note at the start, whose field then stands open. Default `""`. */
  defaultNote?: string | undefined;
  /** The buttons side by side, or one under the other. Default `"row"`. */
  layout?: "row" | "stack" | undefined;
  /** Buttons of 32, 40 or 44px. Default `"md"`. */
  size?: "sm" | "md" | "lg" | undefined;
  /** Takes the buttons out of use. Default `false`. */
  disabled?: boolean | undefined;
  /** The words, for another language. */
  labels?: Partial<DecisionBoxLabels> | undefined;
}

export type DecisionBoxProps = Omit<PartProps<"div">, keyof DecisionBoxOwnProps | "children"> &
  DecisionBoxOwnProps;

/** The id of what a picker gave: the text itself, or the item's. */
function idOf(value: unknown): string | null {
  if (typeof value === "string" && value !== "") return value;
  if (typeof value === "number") return String(value);
  if (typeof value !== "object" || value === null) return null;
  const { id, value: inner } = value as { id?: unknown; value?: unknown };
  return idOf(id ?? inner);
}

const messageOf = (error: unknown, fallback: string) =>
  (error instanceof Error ? error.message : typeof error === "string" ? error : "") || fallback;

/**
 * One person's vote: Approve, Refuse or Send back, with a reason where one is wanted, or the matter
 * handed to somebody else. It knows nothing of steps or of who else votes.
 */
export const DecisionBox = forwardRef<HTMLDivElement, DecisionBoxProps>(
  function DecisionBox(props, ref) {
    // Another matter begins anew, and a late answer about the last one is of no use.
    return <Box key={props.subject} ref={ref} {...props} />;
  },
);

const Box = forwardRef<HTMLDivElement, DecisionBoxProps>(function Box(
  {
    subject,
    onDecide,
    decisions = ["yes", "no", "back"],
    reasonNeeded = ["no", "back"],
    reasons,
    onHandOver,
    people,
    disabledReason,
    defaultNote = "",
    layout = "row",
    size = "md",
    disabled = false,
    labels,
    className,
    ...props
  },
  forwardedRef,
) {
  const words = { ...decisionBoxLabels, ...labels };
  const id = useId();
  const root = useRef<HTMLDivElement>(null);
  const ref = useMergedRefs(root, forwardedRef);
  const receipt = useRef<HTMLParagraphElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const opener = useRef<HTMLElement | null>(null);
  const takeFocus = useRef(false);

  const [note, setNote] = useState(defaultNote);
  const [reason, setReason] = useState<string | null>(null);
  const [person, setPerson] = useState<string | null>(null);
  const [asking, setAsking] = useState<Decision | "hand" | null>(null);
  const [noteOpen, setNoteOpen] = useState(defaultNote !== "");
  const [missing, setMissing] = useState(false);
  const [sent, setSent] = useState<Decision | "hand" | null>(null);
  const [done, setDone] = useState<Decision | "hand" | null>(null);
  const { announce, region } = useAnnounce();

  const action = useAsyncAction(
    async (_, decision: Decision | "hand", answer: DecisionAnswer, to: string) => {
      if (decision === "hand") await onHandOver?.(to, answer.note);
      else await onDecide?.(decision, answer);
    },
  );
  const busy = action.pending;
  const blocked = disabled || (disabledReason !== undefined && disabledReason !== null);
  const rests = busy || blocked;
  const canHandOver = onHandOver !== undefined && isValidElement(people);

  const send = async (decision: Decision | "hand", answer: DecisionAnswer, to = "") => {
    setSent(decision);
    const result = await action.run(decision, answer, to);
    if (!result.ok) return;
    const box = root.current;
    const hadFocus = box?.contains(box.ownerDocument.activeElement) ?? false;
    takeFocus.current = hadFocus;
    setDone(decision);
    if (!hadFocus) announce(words.decided(decision, subject));
  };

  useEffect(() => {
    if (done !== null && takeFocus.current) receipt.current?.focus();
  }, [done]);

  // Into the first field of what has just opened.
  useEffect(() => {
    if (asking === null) return;
    panel.current
      ?.querySelector<HTMLElement>(
        "[data-slot=decision-box-first] :is([role=radio], [role=combobox], textarea, input:not([type=hidden], [aria-hidden]), button)",
      )
      ?.focus();
  }, [asking]);

  const open = (next: Decision | "hand", from: HTMLElement) => {
    opener.current = from;
    action.reset();
    setMissing(false);
    if (asking === next) {
      panel.current?.querySelector<HTMLElement>("textarea")?.focus();
      return;
    }
    setAsking(next);
  };

  const close = () => {
    setAsking(null);
    setMissing(false);
    opener.current?.focus();
  };

  const press = (decision: Decision, from: HTMLElement) => {
    if (rests) return;
    if (reasonNeeded.includes(decision)) {
      open(decision, from);
      return;
    }
    setAsking(null);
    setMissing(false);
    void send(decision, { note: note.trim() });
  };

  const submit = () => {
    if (rests || asking === null) return;
    const text = note.trim();
    if (asking === "hand") {
      if (person === null) {
        setMissing(true);
        panel.current
          ?.querySelector<HTMLElement>("[data-slot=decision-box-first] :is(input, button)")
          ?.focus();
        return;
      }
      void send("hand", { note: text }, person);
      return;
    }
    if (reason === null && text === "") {
      setMissing(true);
      panel.current?.querySelector<HTMLElement>("textarea")?.focus();
      return;
    }
    void send(asking, { ...(reason === null ? {} : { reason }), note: text });
  };

  const onEscape = (event: KeyboardEvent) => {
    if (event.key !== "Escape" || event.nativeEvent.isComposing || busy) return;
    // It takes back this step, and doesn't close a dialog around it.
    event.preventDefault();
    event.stopPropagation();
    close();
  };

  const button = {
    size,
    disabled: rests,
    focusableWhenDisabled: true,
    className: cn("max-w-full whitespace-normal", layout === "stack" && "w-full"),
  };
  const whyId = `${id}why`;
  const described = blocked && disabledReason ? whyId : undefined;
  const errorId = `${id}error`;
  const noteId = `${id}note`;
  const asksReason = asking !== null && asking !== "hand";
  const showPanel = asking !== null;
  const showNote = noteOpen || showPanel;
  const state = done !== null ? "decided" : busy ? "sending" : blocked ? "blocked" : "open";

  return usePart(
    "div",
    "decision-box",
    "flex w-full min-w-0 flex-col gap-3 wrap-anywhere",
    {
      className,
      ...props,
      children: (
        <>
          {done !== null ? (
            <p
              ref={receipt}
              tabIndex={-1}
              data-slot="decision-box-receipt"
              data-decision={done}
              className="rounded-sm text-sm focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring"
            >
              <bdi>{words.decided(done, subject)}</bdi>
            </p>
          ) : (
            <>
              <div
                data-slot="decision-box-buttons"
                className={cn(
                  "flex min-w-0 gap-2",
                  layout === "stack" ? "flex-col" : "flex-wrap items-center",
                )}
              >
                {decisions.map((decision) => (
                  <Button
                    key={decision}
                    {...button}
                    data-decision={decision}
                    variant={decision === "yes" ? "default" : "outline"}
                    loading={busy && sent === decision && asking === null}
                    aria-label={words.action(words[decision], subject)}
                    aria-describedby={described}
                    aria-expanded={
                      reasonNeeded.includes(decision) ? asking === decision : undefined
                    }
                    aria-controls={asking === decision ? `${id}panel` : undefined}
                    onClick={(event) => press(decision, event.currentTarget)}
                  >
                    {words[decision]}
                  </Button>
                ))}
                {canHandOver && (
                  <Button
                    {...button}
                    data-decision="hand"
                    variant="ghost"
                    aria-label={words.action(words.handOver, subject)}
                    aria-describedby={described}
                    aria-expanded={asking === "hand"}
                    aria-controls={asking === "hand" ? `${id}panel` : undefined}
                    onClick={(event) => {
                      if (!rests) open("hand", event.currentTarget);
                    }}
                  >
                    {words.handOver}
                  </Button>
                )}
                {!showNote && !blocked && (
                  <Button
                    size={size}
                    variant="link"
                    disabled={busy}
                    focusableWhenDisabled
                    className={cn("h-auto min-h-6 px-1", layout === "stack" && "w-full")}
                    onClick={() => setNoteOpen(true)}
                  >
                    {words.addNote}
                  </Button>
                )}
              </div>
              {described && (
                <p
                  id={whyId}
                  data-slot="decision-box-why"
                  className="min-w-0 text-muted-foreground text-sm"
                >
                  {disabledReason}
                </p>
              )}
              {showNote && !blocked && (
                // biome-ignore lint/a11y/noStaticElementInteractions: it only hears the keys of the fields
                <div
                  ref={panel}
                  id={`${id}panel`}
                  data-slot="decision-box-panel"
                  className="flex min-w-0 flex-col gap-2"
                  onKeyDown={showPanel ? onEscape : undefined}
                >
                  {asking === "hand" && isValidElement(people) && (
                    <div data-slot="decision-box-first" className="flex min-w-0 flex-col gap-1.5">
                      <span id={`${id}person`} data-slot="decision-box-label" className="text-sm">
                        {words.person}
                      </span>
                      {/* biome-ignore lint/a11y/useSemanticElements: the control is the app's */}
                      <div
                        role="group"
                        aria-labelledby={`${id}person`}
                        aria-describedby={missing ? errorId : undefined}
                        className="min-w-0"
                      >
                        {cloneElement(people as ReactElement<Record<string, unknown>>, {
                          onValueChange: (value: unknown, ...rest: unknown[]) => {
                            (
                              (people as ReactElement<Record<string, unknown>>).props
                                .onValueChange as ((...args: unknown[]) => void) | undefined
                            )?.(value, ...rest);
                            setPerson(idOf(value));
                            setMissing(false);
                          },
                        })}
                      </div>
                    </div>
                  )}
                  {asksReason && reasons && reasons.length > 0 && (
                    <div data-slot="decision-box-first" className="min-w-0">
                      <ChoiceChips
                        aria-label={words.readyReasons}
                        aria-describedby={missing ? errorId : undefined}
                        size="sm"
                        value={reason}
                        readOnly={busy}
                        onValueChange={(next) => {
                          setReason(next);
                          setMissing(false);
                        }}
                      >
                        {reasons.map((each) => (
                          <ChoiceChip key={each.id} value={each.id}>
                            {each.label}
                          </ChoiceChip>
                        ))}
                      </ChoiceChips>
                    </div>
                  )}
                  <div
                    data-slot={
                      asksReason && !reasons?.length ? "decision-box-first" : "decision-box-field"
                    }
                    className="flex min-w-0 flex-col gap-1.5"
                  >
                    <label htmlFor={noteId} data-slot="decision-box-label" className="text-sm">
                      {asksReason ? words.reason : words.note}
                    </label>
                    <Textarea
                      id={noteId}
                      autoGrow
                      rows={2}
                      className="min-h-16"
                      value={note}
                      readOnly={busy}
                      aria-invalid={(missing && asksReason) || undefined}
                      aria-describedby={missing && asksReason ? errorId : undefined}
                      onValueChange={(next) => {
                        setNote(next);
                        setMissing(false);
                      }}
                    />
                  </div>
                  {missing && (
                    <p
                      id={errorId}
                      data-slot="decision-box-missing"
                      className="text-destructive text-sm"
                    >
                      {asking === "hand" ? words.personMissing : words.reasonMissing}
                    </p>
                  )}
                  {showPanel && (
                    <div data-slot="decision-box-confirm" className="flex flex-wrap gap-2">
                      <Button
                        {...button}
                        data-send=""
                        loading={busy && sent === asking}
                        aria-label={words.action(
                          asking === "hand" ? words.handOver : words[asking as Decision],
                          `${subject}: ${words.send}`,
                        )}
                        onClick={submit}
                      >
                        {words.send}
                      </Button>
                      <Button {...button} variant="ghost" data-cancel="" onClick={close}>
                        {words.cancel}
                      </Button>
                    </div>
                  )}
                </div>
              )}
              {action.error !== null && (
                <p role="alert" data-slot="decision-box-error" className="text-destructive text-sm">
                  {messageOf(action.error, words.failed)}
                </p>
              )}
            </>
          )}
          {region}
        </>
      ),
    },
    ref as ForwardedRef<HTMLElement>,
    {
      role: "group",
      "aria-label": words.group(subject),
      "data-state": state,
      "data-asking": asking ?? undefined,
    },
  );
});
