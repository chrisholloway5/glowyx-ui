"use client";

import { cn } from "cn";
import { XIcon } from "lucide-react";
import {
  forwardRef,
  type ReactNode,
  type RefObject,
  useEffect,
  useId,
  useRef,
  useState,
} from "react";
import { useControllableState } from "../../hooks/use-controllable-state.js";
import { type FormResult, useFormSubmit } from "../../hooks/use-form-submit.js";
import { useIsomorphicLayoutEffect } from "../../hooks/use-isomorphic-layout-effect.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { useStableCallback } from "../../hooks/use-stable-callback.js";
import { isSubmitKey } from "../../lib/submit-key.js";
import { Button } from "./button.js";
import { CharacterCount } from "./character-count.js";
import { ChoiceChip, ChoiceChips } from "./choice-chips.js";
import { Collapsible, CollapsibleContent } from "./collapsible.js";
import { InlineMessage } from "./inline-message.js";
import { Popover, PopoverContent } from "./popover.js";
import { Textarea } from "./textarea.js";

export type AnswerRating = "up" | "down";

/** A reason to choose. A plain text is its own value. */
export type AnswerFeedbackReason = string | { value: string; label: string };

export interface AnswerFeedbackAnswer {
  rating: AnswerRating;
  /** The values of the chosen reasons. */
  reasons: string[];
  /** What was written, without space around it. */
  note: string;
}

export interface AnswerFeedbackLabels {
  /** The title after a thumb down. Default "What was wrong?". */
  down: string;
  /** The title after a thumb up. Default "What was good?". */
  up: string;
  /** Names the text box, and stands in it while it is empty. Default "Anything else? (optional)". */
  note: string;
  /** Default "Send". */
  send: string;
  /** The same button after a failure. Default "Try again". */
  retry: string;
  /** Default "Thank you, that helps." */
  thanks: string;
  /** Default "That didn't arrive. What you entered is still here." */
  failed: string;
  /** Default "Close". */
  close: string;
}

const english: AnswerFeedbackLabels = {
  down: "What was wrong?",
  up: "What was good?",
  note: "Anything else? (optional)",
  send: "Send",
  retry: "Try again",
  thanks: "Thank you, that helps.",
  failed: "That didn't arrive. What you entered is still here.",
  close: "Close",
};

export interface AnswerFeedbackOpenDetails {
  /** `rating`: a thumb was pressed or taken back. `sent`: the thanks have been there long enough. */
  reason: "rating" | "sent" | "close-press" | "escape-key" | "outside-press";
}

export interface AnswerFeedbackOwnProps {
  /** Which thumb is pressed. When that changes it opens, and with `null` it closes. */
  rating: AnswerRating | null;
  /**
   * What to choose from. With `{ down: […] }` only a thumb down is asked about. Default: a text box
   * alone, for both.
   */
  reasons?:
    | readonly AnswerFeedbackReason[]
    | { [Rating in AnswerRating]?: readonly AnswerFeedbackReason[] | undefined }
    | undefined;
  /** Runs with what was chosen and written. When its promise fails, that is said and all of it stays. */
  onSubmit: (
    answer: AnswerFeedbackAnswer,
    // biome-ignore lint/suspicious/noConfusingVoidType: a function that returns nothing is a success
  ) => void | Promise<FormResult | void>;
  /** Whether it is open, when you decide that. */
  open?: boolean | undefined;
  /** Whether it is open at the start. Default `false`, whatever the rating is. */
  defaultOpen?: boolean | undefined;
  /** Runs when it opens or closes. */
  onOpenChange?: ((open: boolean, details: AnswerFeedbackOpenDetails) => void) | undefined;
  /** Below the answer, where it moves what follows, or in a popover for a narrow panel. Default `"inline"`. */
  layout?: "inline" | "popover" | undefined;
  /** What the popover stands at. Default: the button that opened it. */
  anchor?: RefObject<Element | null> | undefined;
  /** Leaves the text box out with `false`. Default `true`. */
  note?: boolean | undefined;
  /** The most that can be written. Default `1000`. */
  maxLength?: number | undefined;
  /** Says what is sent along, such as the chat. */
  disclosure?: ReactNode | undefined;
  /** The size of the text and the buttons. Default `"md"`. */
  size?: "sm" | "md" | undefined;
  /** The words, for another language. */
  labels?: Partial<AnswerFeedbackLabels> | undefined;
}

export type AnswerFeedbackProps = AnswerFeedbackOwnProps &
  Omit<PartProps<"form">, keyof AnswerFeedbackOwnProps | "children">;

/** So long the thanks stay, in ms. */
const THANKS = 4000;

interface QuestionProps
  extends Omit<PartProps<"form">, "onSubmit" | "title">,
    Pick<AnswerFeedbackOwnProps, "onSubmit" | "disclosure"> {
  rating: AnswerRating;
  reasonsToChoose: readonly AnswerFeedbackReason[];
  hasNote: boolean;
  maxLength: number;
  size: "sm" | "md";
  words: AnswerFeedbackLabels;
  isCard: boolean;
  /** The button that opened it, which gets the focus back. */
  origin: { current: HTMLElement | null };
  title: RefObject<HTMLParagraphElement | null>;
  onClose: (reason: AnswerFeedbackOpenDetails["reason"]) => void;
}

/** Lives as long as it is open, for one thumb: the other one is asked about anew. */
const Question = forwardRef<HTMLElement, QuestionProps>(function Question(
  {
    rating,
    reasonsToChoose,
    hasNote,
    maxLength,
    size,
    words,
    isCard,
    origin,
    title,
    onClose,
    onSubmit,
    disclosure,
    ...props
  },
  ref,
) {
  const id = useId();
  const body = useRef<HTMLDivElement>(null);
  const [reasons, setReasons] = useState<string[]>([]);
  const [note, setNote] = useState("");
  /** The height of the form when it was sent, for the thanks in its place. */
  const [height, setHeight] = useState(0);
  const [spoken, setSpoken] = useState("");
  const isInside = () => Boolean(body.current?.contains(document.activeElement));

  const { submit, pending, message, done } = useFormSubmit<AnswerFeedbackAnswer>(
    async (answer) => onSubmit(answer),
    {
      offlineMessage: words.failed,
      onDone: () => {
        setHeight(body.current?.offsetHeight ?? 0);
        // The button goes. Whoever had the focus here is read the thanks by getting it there.
        if (isInside()) body.current?.focus();
        else setSpoken(words.thanks);
      },
    },
  );
  const isEmpty = reasons.length === 0 && note.trim() === "";
  const isNearLimit = note.length >= maxLength * 0.8;
  const send = () => {
    if (!isEmpty && !pending) submit({ rating, reasons, note: note.trim() });
  };

  // Only a press opens it with the focus: nobody is taken away from what they are writing.
  useIsomorphicLayoutEffect(() => {
    const active = document.activeElement;
    if (!(active instanceof HTMLElement) || !active.matches("button, a, [role=button]")) return;
    if (!body.current?.contains(active)) origin.current = active;
    title.current?.focus({ preventScroll: true });
  }, [origin, title]);

  const leave = useStableCallback((reason: AnswerFeedbackOpenDetails["reason"]) => {
    if (isInside() && origin.current?.isConnected) origin.current.focus({ preventScroll: true });
    onClose(reason);
  });
  useEffect(() => {
    if (!done) return;
    const timer = setTimeout(() => leave("sent"), THANKS);
    return () => clearTimeout(timer);
  }, [done, leave]);

  const text = size === "sm" ? "text-[0.8125rem]/5" : "text-sm";
  return usePart(
    "form",
    "answer-feedback",
    cn(
      "w-full min-w-0 text-card-foreground",
      isCard && "max-w-md rounded-lg border border-border bg-card p-3",
    ),
    {
      noValidate: true,
      "aria-labelledby": `${id}-title`,
      ...props,
      onSubmit: (event) => {
        event.preventDefault();
        // A form of the page around a popover has nothing to do with this one.
        event.stopPropagation();
        send();
      },
      onKeyDown: (event) => {
        props.onKeyDown?.(event);
        if (event.key !== "Escape" || event.defaultPrevented || !isCard) return;
        event.preventDefault();
        event.stopPropagation();
        leave("escape-key");
      },
      children: (
        <>
          <div
            ref={body}
            tabIndex={-1}
            {...(done && { role: "group", "aria-labelledby": `${id}-title` })}
            data-slot="answer-feedback-body"
            style={done ? { minHeight: height } : undefined}
            className={cn(
              "flex flex-col rounded-sm focus-visible:outline-hidden",
              done ? "items-start justify-center" : "gap-3",
            )}
          >
            {done ? (
              <InlineMessage id={`${id}-title`} tone="success" size={size}>
                {words.thanks}
              </InlineMessage>
            ) : (
              <>
                <div data-slot="answer-feedback-head" className="flex items-start gap-2">
                  <p
                    ref={title as RefObject<HTMLParagraphElement>}
                    id={`${id}-title`}
                    tabIndex={-1}
                    data-slot="answer-feedback-title"
                    className={cn(
                      "m-0 min-w-0 flex-1 rounded-sm font-medium wrap-break-word",
                      "focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring focus-visible:ring-offset-[length:var(--glowyx-ring-offset,2px)] focus-visible:ring-offset-card",
                      text,
                    )}
                  >
                    {words[rating]}
                  </p>
                  <Button
                    variant="ghost"
                    size="icon-xs"
                    aria-label={words.close}
                    className="-me-1 -mt-0.5"
                    onClick={() => leave("close-press")}
                  >
                    <XIcon aria-hidden="true" data-slot="answer-feedback-icon" />
                  </Button>
                </div>
                {reasonsToChoose.length > 0 && (
                  <ChoiceChips
                    multiple
                    variant="soft"
                    size={size}
                    aria-labelledby={`${id}-title`}
                    readOnly={pending}
                    value={reasons}
                    onValueChange={setReasons}
                  >
                    {reasonsToChoose.map((reason) => {
                      const { value, label } =
                        typeof reason === "string" ? { value: reason, label: reason } : reason;
                      return (
                        <ChoiceChip key={value} value={value}>
                          {label}
                        </ChoiceChip>
                      );
                    })}
                  </ChoiceChips>
                )}
                {hasNote && (
                  <div data-slot="answer-feedback-note" className="flex flex-col gap-1">
                    <Textarea
                      autoGrow
                      rows={2}
                      aria-label={words.note}
                      aria-describedby={isNearLimit ? `${id}-count` : undefined}
                      placeholder={words.note}
                      maxLength={maxLength}
                      readOnly={pending}
                      className="max-h-40 min-h-16"
                      value={note}
                      onValueChange={setNote}
                      onKeyDown={(event) => {
                        if (!isSubmitKey(event, "mod-enter")) return;
                        event.preventDefault();
                        send();
                      }}
                    />
                    {isNearLimit && (
                      <CharacterCount
                        id={`${id}-count`}
                        unit="code-units"
                        max={maxLength}
                        value={note}
                        className="self-end"
                      />
                    )}
                  </div>
                )}
                <InlineMessage tone="error" live="polite">
                  {message ?? undefined}
                </InlineMessage>
                <div
                  data-slot="answer-feedback-end"
                  className="flex flex-wrap items-center justify-end gap-x-3 gap-y-2"
                >
                  {disclosure != null && (
                    <span
                      data-slot="answer-feedback-disclosure"
                      className="min-w-0 flex-[1_1_10rem] text-muted-foreground text-xs"
                    >
                      {disclosure}
                    </span>
                  )}
                  <Button type="submit" size="sm" disabled={isEmpty} loading={pending}>
                    {message ? words.retry : words.send}
                  </Button>
                </div>
              </>
            )}
          </div>
          <span role="status" data-slot="answer-feedback-status" className="sr-only">
            {spoken}
          </span>
        </>
      ),
    },
    ref,
    { "data-rating": rating, "data-size": size, "data-state": done ? "sent" : "open" },
  );
});

/**
 * Asks what was wrong, or right, with an answer, once a thumb has been pressed. The rating itself counts
 * without it: closing it loses nothing.
 */
export const AnswerFeedback = forwardRef<HTMLElement, AnswerFeedbackProps>(function AnswerFeedback(
  {
    rating,
    reasons = [],
    open: openProp,
    defaultOpen = false,
    onOpenChange,
    layout = "inline",
    anchor,
    note = true,
    maxLength = 1000,
    size = "md",
    labels,
    ...props
  },
  ref,
) {
  const given = Object.entries(labels ?? {}).filter(([, word]) => word !== undefined);
  const words: AnswerFeedbackLabels = { ...english, ...Object.fromEntries(given) };
  const [open, setOpen] = useControllableState<boolean, [AnswerFeedbackOpenDetails]>({
    value: openProp,
    defaultValue: defaultOpen,
    onValueChange: onOpenChange,
    name: "open",
  });
  const all = Array.isArray(reasons)
    ? { up: reasons as readonly AnswerFeedbackReason[], down: reasons }
    : (reasons as Exclude<typeof reasons, readonly unknown[]>);
  const isAsked = rating !== null && all[rating] !== undefined;

  const before = useRef(rating);
  useEffect(() => {
    if (before.current === rating) return;
    before.current = rating;
    if (open !== isAsked) setOpen(isAsked, { reason: "rating" });
  }, [rating, open, isAsked, setOpen]);

  // While it closes it still shows what it was open for.
  const [last, setLast] = useState<AnswerRating>(rating ?? "down");
  if (rating !== null && rating !== last) setLast(rating);

  const place = useRef<HTMLSpanElement>(null);
  const origin = useRef<HTMLElement>(null);
  const title = useRef<HTMLParagraphElement>(null);
  const question = (
    <Question
      {...props}
      key={last}
      ref={ref}
      rating={last}
      reasonsToChoose={all[last] ?? []}
      hasNote={note}
      isCard={layout === "inline"}
      onClose={(reason) => setOpen(false, { reason })}
      {...{ maxLength, size, words, origin, title }}
    />
  );
  if (layout === "popover") {
    return (
      <>
        <span ref={place} aria-hidden="true" data-slot="answer-feedback-place" />
        <Popover
          open={open}
          onOpenChange={(next, { reason }) =>
            setOpen(next, { reason: reason === "escape-key" ? "escape-key" : "outside-press" })
          }
        >
          <PopoverContent
            anchor={() => anchor?.current ?? origin.current ?? place.current}
            aria-label={words[last]}
            initialFocus={title}
            finalFocus={() => origin.current ?? true}
            className="max-w-(--available-width)"
            size="lg"
          >
            {question}
          </PopoverContent>
        </Popover>
      </>
    );
  }
  return (
    <Collapsible open={open}>
      <CollapsibleContent>{question}</CollapsibleContent>
    </Collapsible>
  );
});
