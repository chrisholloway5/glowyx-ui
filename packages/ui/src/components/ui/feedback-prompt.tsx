"use client";

import { Field as BaseField } from "@base-ui/react/field";
import { Radio as BaseRadio } from "@base-ui/react/radio";
import { RadioGroup as BaseRadioGroup } from "@base-ui/react/radio-group";
import { cn } from "cn";
import { ThumbsDownIcon, ThumbsUpIcon } from "lucide-react";
import {
  type ComponentPropsWithoutRef,
  createContext,
  type FocusEvent,
  type ForwardedRef,
  forwardRef,
  type KeyboardEvent,
  type MouseEvent,
  type ReactNode,
  type RefObject,
  useContext,
  useId,
  useImperativeHandle,
  useRef,
  useState,
} from "react";
import { useAnnounce } from "../../hooks/use-announce.js";
import { useAsyncAction } from "../../hooks/use-async-action.js";
import { useControllableState } from "../../hooks/use-controllable-state.js";
import { useDebouncedCallback } from "../../hooks/use-debounced-callback.js";
import { useDismissed } from "../../hooks/use-dismissed.js";
import { useFormReset, useResetValue } from "../../hooks/use-form-reset.js";
import { useIsomorphicLayoutEffect } from "../../hooks/use-isomorphic-layout-effect.js";
import { useMergedRefs } from "../../hooks/use-merged-refs.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { useReducedMotion } from "../../hooks/use-reduced-motion.js";
import { useTimeout } from "../../hooks/use-timeout.js";
import { cardClasses } from "../../lib/card-classes.js";
import { mergeClassName } from "../../lib/merge-class-name.js";
import { isSubmitKey } from "../../lib/submit-key.js";
import { Button } from "./button.js";
import { ChoiceChip, ChoiceChips } from "./choice-chips.js";
import {
  FloatingCard,
  FloatingCardClose,
  type FloatingCardDetails,
  type FloatingCardOwnProps,
  type FloatingCardProps,
  FloatingCardTitle,
} from "./floating-card.js";
import { InlineMessage } from "./inline-message.js";
import { OpinionScale, type OpinionScaleProps } from "./opinion-scale.js";
import { Textarea } from "./textarea.js";

/** Thumbs give `"up"` or `"down"`, faces 1 to 5, and a score 0 to 10. */
export type FeedbackValue = "up" | "down" | number;

/** The browser's event, and a way to stop the change. */
export interface FeedbackScaleChangeDetails {
  event: Event;
  /** Keeps the answer as it was. */
  cancel: () => void;
}

/** The words of the steps. */
export interface FeedbackScaleLabels {
  /** The thumbs. Default `"Yes"` and `"No"`. */
  up: string;
  down: string;
  /** The five faces, the saddest first. Default `"Very bad"` to `"Very good"`. */
  faces: readonly string[];
  /** Below the 0 and the 10 of a score. Default `"Not likely"` and `"Very likely"`. */
  start: string;
  end: string;
}

const scaleLabels: FeedbackScaleLabels = {
  up: "Yes",
  down: "No",
  faces: ["Very bad", "Bad", "Okay", "Good", "Very good"],
  start: "Not likely",
  end: "Very likely",
};

export interface FeedbackScaleOwnProps {
  /** Two thumbs, five faces, or the numbers from 0 to 10. Default `"thumbs"`. */
  scale?: "thumbs" | "faces" | "score" | undefined;
  /** The answer, when you control it: `null` while there is none. */
  value?: FeedbackValue | null | undefined;
  /** The answer at the start, and after a form's reset. Default `null`. */
  defaultValue?: FeedbackValue | null | undefined;
  /** Runs with the new answer. */
  onValueChange?: ((value: FeedbackValue, details: FeedbackScaleChangeDetails) => void) | undefined;
  /** Buttons of 32 or 40px. A finger has 40 either way. Default `"md"`. */
  size?: "sm" | "md" | undefined;
  /** The words, for another language or another question. */
  labels?: Partial<FeedbackScaleLabels> | undefined;
}

export type FeedbackScaleProps = Omit<
  BaseRadioGroup.Props<FeedbackValue>,
  keyof FeedbackScaleOwnProps | "children"
> &
  FeedbackScaleOwnProps;

/** What the second question is about, once somebody has answered the first. */
export interface FeedbackFollowUp {
  /** Such as `"What was missing?"`. */
  question: string;
  /** Short answers to choose from, before the text box. */
  tags?: readonly (string | { value: string; label: string })[] | undefined;
  /** Stands in the empty text box. Default `"Tell us more, if you like"`. */
  placeholder?: string | undefined;
}

/** What `onSubmit` is given. */
export interface FeedbackAnswer {
  /** The same for every answer to one prompt, until it leaves the page: a later one replaces the first. */
  id: string;
  value: FeedbackValue;
  /** Empty with the first press, and when there is nothing to say. */
  comment: string;
  tags: string[];
}

/** The words that the prompt writes itself. */
export interface FeedbackPromptLabels extends FeedbackScaleLabels {
  /** The button below the comment. Default `"Send"`. */
  send: string;
  /** In the empty text box. Default `"Tell us more, if you like"`. */
  placeholder: string;
  /** After an answer that didn't arrive, and the button beside it. */
  failed: string;
  retry: string;
  /** The cross of a floating one. Default `"Close"`. */
  close: string;
}

const promptLabels: FeedbackPromptLabels = {
  ...scaleLabels,
  send: "Send",
  placeholder: "Tell us more, if you like",
  failed: "That didn't get through.",
  retry: "Try again",
  close: "Close",
};

const questions = {
  thumbs: "Was this helpful?",
  faces: "How was it?",
  score: "How likely are you to recommend us?",
};

/** Why a floating one came or went: `answered` is by itself, after the thanks. */
export interface FeedbackPromptOpenDetails extends Omit<FloatingCardDetails, "reason"> {
  reason: FloatingCardDetails["reason"] | "answered";
}

export interface FeedbackPromptOwnProps
  extends Pick<FloatingCardOwnProps, "position" | "strategy" | "open" | "defaultOpen"> {
  /** Two thumbs, five faces, or the numbers from 0 to 10. Default `"thumbs"`. */
  scale?: "thumbs" | "faces" | "score" | undefined;
  /**
   * What is asked. Default `"Was this helpful?"`, with faces `"How was it?"`, and with a score `"How
   * likely are you to recommend us?"`.
   */
  question?: ReactNode | undefined;
  /** The answer, when you control it: `null` while there is none. */
  value?: FeedbackValue | null | undefined;
  /** The answer at the start. Default `null`. */
  defaultValue?: FeedbackValue | null | undefined;
  /** Runs with each new answer, also while the arrow keys are on their way to one. */
  onValueChange?: ((value: FeedbackValue, details: FeedbackScaleChangeDetails) => void) | undefined;
  /**
   * Stores an answer: at once with the first press, and again with the same `id` when it is changed
   * or a comment is sent. When its promise is rejected, everything stays and people can try again.
   */
  onSubmit?: ((answer: FeedbackAnswer) => void | Promise<void>) | undefined;
  /** What to ask next, after this answer. `null` asks nothing. Default: nothing is asked. */
  followUp?: ((value: FeedbackValue) => FeedbackFollowUp | null) | undefined;
  /** Said at the end. Default `"Thanks for your feedback."`. */
  thanks?: ReactNode | undefined;
  /** In the text, on a card, or on a small card in a corner that comes later. Default `"inline"`. */
  layout?: "inline" | "card" | "floating" | undefined;
  /** Text of 13 or 14px and buttons of 32 or 40. A floating one is always small. Default `"md"`. */
  size?: "sm" | "md" | undefined;
  /**
   * The key under which this browser remembers that somebody answered, or closed a floating one. It
   * isn't drawn then.
   */
  rememberAs?: string | undefined;
  /** After so many days it asks again. Default `90`. */
  days?: number | undefined;
  /** How many seconds a floating one waits, and then until nobody is writing. Default `20`. */
  delay?: number | undefined;
  /** Called when a floating one comes and goes, with the reason. */
  onOpenChange?: ((open: boolean, details: FeedbackPromptOpenDetails) => void) | undefined;
  /** The words, for a page in another language. */
  labels?: Partial<FeedbackPromptLabels> | undefined;
  /** The parts, to put something among them. Default: all four. */
  children?: ReactNode | undefined;
}

export type FeedbackPromptProps = FeedbackPromptOwnProps &
  Omit<PartProps<"div">, keyof FeedbackPromptOwnProps>;

interface Prompt {
  scale: "thumbs" | "faces" | "score";
  size: "sm" | "md";
  isFloating: boolean;
  labels: FeedbackPromptLabels;
  question: ReactNode;
  questionId: string;
  thanks: ReactNode;
  value: FeedbackValue | null;
  change: (value: FeedbackValue, details: FeedbackScaleChangeDetails) => void;
  onScaleKey: (event: KeyboardEvent) => void;
  onScaleLeft: (event: FocusEvent) => void;
  followUp: FeedbackFollowUp | null;
  comment: string;
  setComment: (comment: string) => void;
  tags: string[];
  setTags: (tags: string[]) => void;
  /** Sends the comment. */
  send: () => void;
  isSending: boolean;
  hasFailed: boolean;
  /** The vote has arrived and nothing else is asked: thanks, beside the buttons. */
  isThanked: boolean;
  /** All is said: thanks, in place of everything else. */
  isOver: boolean;
}

const PromptContext = createContext<Prompt | null>(null);

function usePrompt(part: string): Prompt {
  const prompt = useContext(PromptContext);
  if (!prompt) throw new Error(`Glowyx UI: ${part} must be inside a FeedbackPrompt.`);
  return prompt;
}

/** What is sent. A final one is followed by the thanks. */
type Submission = FeedbackAnswer & { isFinal: boolean };

/** How long the arrow keys may rest on a step before it is the answer, in milliseconds. */
const SETTLED = 1000;
/** How long a floating one says thanks, in milliseconds. */
const THANKS = 5000;

/** `randomUUID` is missing on a page without https. */
const newId = () =>
  globalThis.crypto?.randomUUID?.() ??
  `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;

type CrossProps = ComponentPropsWithoutRef<"button"> & { press: RefObject<(() => void) | null> };

/** Hands out what its press does: a click made by a script would close every popover on the page. */
const Cross = forwardRef<HTMLButtonElement, CrossProps>(function Cross(
  { press, onClick, ...props },
  ref,
) {
  useImperativeHandle(press, () => () => onClick?.({} as MouseEvent<HTMLButtonElement>));
  return <button type="button" {...props} onClick={onClick} ref={ref} />;
});

const valueOfTag = (tag: string | { value: string }) => (typeof tag === "string" ? tag : tag.value);

/**
 * Asks how something was, and then why. The first press is sent at once, so no answer is lost because
 * somebody didn't write.
 */
export const FeedbackPrompt = forwardRef<HTMLDivElement, FeedbackPromptProps>(
  function FeedbackPrompt(
    {
      scale = "thumbs",
      question = questions[scale],
      value: valueProp,
      defaultValue = null,
      onValueChange,
      onSubmit,
      followUp,
      thanks = "Thanks for your feedback.",
      layout = "inline",
      size: sizeProp = "md",
      rememberAs,
      days = 90,
      delay = 20,
      open,
      defaultOpen,
      onOpenChange,
      position,
      strategy,
      labels: ownLabels,
      children,
      ...props
    },
    ref,
  ) {
    const labels = { ...promptLabels, ...ownLabels };
    const isFloating = layout === "floating";
    const size = isFloating ? "sm" : sizeProp;
    const questionId = useId();
    const root = useRef<HTMLElement>(null);
    const { announce, region } = useAnnounce();
    const [value, setValue] = useControllableState<FeedbackValue | null>({
      value: valueProp,
      defaultValue,
    });

    // What was stored before this prompt came is what counts: its own answer mustn't take it away.
    const { dismissed, known, dismiss } = useDismissed(rememberAs, { days });
    const [before, setBefore] = useState<{ key: string | undefined; dismissed: boolean }>();
    if (known && before?.key !== rememberAs) setBefore({ key: rememberAs, dismissed });
    const isKnown = rememberAs === undefined || before?.key === rememberAs;
    const wasAsked = rememberAs !== undefined && isKnown && before?.dismissed === true;

    const [comment, setComment] = useState("");
    const [tags, setTags] = useState<string[]>([]);
    /** Whether what was sent last is the comment, and whether that was the button for another try. */
    const [isFinal, setIsFinal] = useState(false);
    const [isRetry, setIsRetry] = useState(false);
    const [isOver, setIsOver] = useState(false);
    /** The answer that has arrived last. */
    const [arrived, setArrived] = useState<FeedbackValue | null>(null);

    const id = useRef<string | null>(null);
    /** What has to arrive in the end. */
    const wanted = useRef<Submission | null>(null);
    /** Whether the focus was in here when the fields went. */
    const hadFocus = useRef(false);

    const noteFocus = () => {
      const active = (root.current?.getRootNode() as Document | undefined)?.activeElement;
      hadFocus.current = Boolean(active && root.current?.contains(active));
      return active;
    };

    const { run, pending, error } = useAsyncAction<void, [Submission]>(
      (_, { id, value, comment, tags }) => onSubmit?.({ id, value, comment, tags }),
      {
        onSuccess(_, sent) {
          if (goOn(sent)) return;
          const active = noteFocus();
          // The button for another try goes, and the focus with it.
          if (active?.closest("[data-slot=feedback-prompt-failure]"))
            root.current?.querySelector<HTMLElement>("[role=radio][data-checked]")?.focus();
          setArrived(sent.value);
          if (wanted.current?.isFinal) setIsOver(true);
          if (rememberAs !== undefined) dismiss();
        },
        onError: (_, sent) => void goOn(sent),
      },
    );
    /** One at a time, so that they arrive in order. Of those that wait only the last is sent. */
    const goOn = (sent: Submission) => {
      const next = wanted.current;
      if (!next || (next.value === sent.value && !next.isFinal) || next === sent) return false;
      run(next);
      return true;
    };
    const submit = (isLast: boolean, answer: Omit<FeedbackAnswer, "id">) => {
      id.current ??= newId();
      wanted.current = { id: id.current, ...answer, isFinal: isLast };
      setIsFinal(isLast);
      run(wanted.current);
    };

    const hasFailed = error !== null && !pending && !isOver;
    const isSending = pending && isFinal;
    const next = value === null ? null : (followUp?.(value) ?? null);
    const isThanked = !next && !pending && arrived !== null && arrived === value;
    const offered = next?.tags?.map(valueOfTag) ?? [];
    const chosenTags = tags.filter((tag) => offered.includes(tag));

    const saidLast = useRef(next?.question);
    const vote = (answer: FeedbackValue) => {
      if (wanted.current?.value === answer && !hasFailed) return;
      const asked = followUp?.(answer)?.question;
      if (asked && asked !== saidLast.current) announce(asked);
      saidLast.current = asked;
      setIsRetry(false);
      submit(false, { value: answer, comment: "", tags: [] });
    };
    // A page that is left still sends what the arrow keys had reached.
    const settle = useDebouncedCallback(vote, SETTLED, { onUnmount: "flush" });
    const byArrow = useRef(false);

    const change = (answer: FeedbackValue, details: FeedbackScaleChangeDetails) => {
      let isStopped = isSending;
      const cancel = () => {
        isStopped = true;
      };
      if (!isStopped) onValueChange?.(answer, { event: details.event, cancel });
      const isPassing = byArrow.current;
      byArrow.current = false;
      if (isStopped) {
        details.cancel();
        return;
      }
      setValue(answer);
      if (isPassing) {
        settle(answer);
        return;
      }
      settle.cancel();
      vote(answer);
    };

    const send = () => {
      if (value === null || isSending) return;
      const text = comment.trim();
      setIsRetry(false);
      if (!text && chosenTags.length === 0 && arrived === value) {
        noteFocus();
        setIsOver(true);
        return;
      }
      submit(true, { value, comment: text, tags: chosenTags });
    };

    const said = isOver ? "over" : isThanked ? "thanked" : "";
    useIsomorphicLayoutEffect(() => {
      const line = root.current?.querySelector<HTMLElement>("[data-slot=feedback-thanks]");
      if (!said || !line) return;
      if (said === "over" && hadFocus.current) line.focus({ preventScroll: true });
      else announce(line.textContent ?? "");
    }, [said, announce]);

    const pressCross = useRef<() => void>(null);
    const isLeaving = useRef(false);
    useTimeout(
      () => {
        isLeaving.current = true;
        pressCross.current?.();
        isLeaving.current = false;
      },
      isFloating && said ? THANKS : null,
    );

    const prompt: Prompt = {
      ...{ scale, size, isFloating, labels, question, questionId, thanks },
      ...{ value, change, comment, setComment, setTags, send, isSending, isThanked, isOver },
      tags: chosenTags,
      followUp: next,
      hasFailed: hasFailed && isFinal,
      onScaleKey({ key }) {
        byArrow.current = key.startsWith("Arrow");
        if (key === "Enter" || key === " ") settle.flush();
      },
      onScaleLeft({ currentTarget, relatedTarget }) {
        if (!currentTarget.contains(relatedTarget as Node | null)) settle.flush();
      },
    };

    // The comment has a button of its own.
    const offersRetry = !isOver && !isFinal && (hasFailed || (pending && isRetry));
    const body = (
      <PromptContext.Provider value={prompt}>
        {children ?? (
          <>
            <FeedbackQuestion />
            <FeedbackScale />
            <FeedbackThanks />
            <FeedbackComment />
          </>
        )}
        {/* Always there, or a screen reader would miss what comes into it. */}
        <div
          data-slot="feedback-prompt-failure"
          className={
            hasFailed || offersRetry
              ? "flex basis-full flex-wrap items-center gap-x-3 gap-y-2"
              : "contents"
          }
        >
          <InlineMessage tone="error" live="assertive" toneLabel={null}>
            {hasFailed && labels.failed}
          </InlineMessage>
          {offersRetry && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              loading={pending}
              onClick={() => {
                if (!wanted.current) return;
                setIsRetry(true);
                run(wanted.current);
              }}
            >
              {labels.retry}
            </Button>
          )}
        </div>
        {region}
      </PromptContext.Provider>
    );
    const setRoot = useMergedRefs<HTMLElement>(root, ref as ForwardedRef<HTMLElement>);
    const own = { "data-scale": scale, "data-layout": layout, "data-size": size };
    const drawn = usePart(
      "div",
      "feedback-prompt",
      cn(
        // Holds the hidden words, which would otherwise escape a box that scrolls.
        "relative min-w-0",
        layout === "card"
          ? [
              cardClasses,
              size === "sm"
                ? "gap-3 p-(--glowyx-feedback-prompt-pad,--spacing(4))"
                : "gap-4 p-(--glowyx-feedback-prompt-pad,--spacing(5))",
            ]
          : // A score has a line of its own, however much room there is.
            scale === "score"
            ? "flex flex-col gap-3"
            : "flex flex-wrap items-center gap-x-4 gap-y-3",
        // Its place is kept until it is known whether somebody has answered already.
        !isKnown && "invisible",
      ),
      { ...props, children: body },
      setRoot,
      own,
    );

    if (wasAsked) return null;
    if (!isFloating) return drawn;
    if (!isKnown) return null;
    const { className, ...rest } = props;
    return (
      <FloatingCard
        ref={setRoot}
        size="sm"
        showAfter={{ seconds: delay }}
        {...{ position, strategy, open, defaultOpen }}
        onOpenChange={(isOpen, details) => {
          onOpenChange?.(isOpen, isLeaving.current ? { ...details, reason: "answered" } : details);
          if (!isOpen && rememberAs !== undefined) dismiss();
        }}
        // A third of a phone's screen is enough for a question, and too little to write in.
        className={cn("gap-3", next && !isOver && "max-sm:max-h-[60dvh]", className)}
        {...own}
        {...(rest as Omit<FloatingCardProps, keyof FloatingCardOwnProps>)}
      >
        {body}
        <FloatingCardClose label={labels.close} render={<Cross press={pressCross} />} />
      </FloatingCard>
    );
  },
);

export type FeedbackQuestionProps = Omit<PartProps<"div">, "id">;

/** The question, which names the scale. Pass `render={<h2 />}` to put it in the page's outline. */
export const FeedbackQuestion = forwardRef<HTMLDivElement, FeedbackQuestionProps>(
  function FeedbackQuestion(props, ref) {
    const { isFloating, isOver, question, questionId, size } = usePrompt("FeedbackQuestion");
    const drawn = usePart(
      "div",
      "feedback-question",
      cn("wrap-break-word min-w-0 font-medium", size === "sm" ? "text-[0.8125rem]/5" : "text-sm"),
      { children: question, ...props, id: questionId },
      ref as ForwardedRef<HTMLElement>,
    );
    if (isOver) return null;
    if (!isFloating) return drawn;
    return (
      <FloatingCardTitle ref={ref} {...props} id={questionId}>
        {props.children ?? question}
      </FloatingCardTitle>
    );
  },
);

/** The five faces, without the round outline: that is the button. */
const faces = [
  "M7 8.7l2.4-1.4M17 8.7l-2.4-1.4M8.9 11.2v.01M15.1 11.2v.01M8 17.4c.9-1.7 2.3-2.5 4-2.5s3.1.8 4 2.5",
  "M8.9 9.6v.01M15.1 9.6v.01M8.6 16.4c.9-.9 2-1.4 3.4-1.4s2.5.5 3.4 1.4",
  "M8.9 9.6v.01M15.1 9.6v.01M8.5 15.4h7",
  "M8.9 9.6v.01M15.1 9.6v.01M8 14.4c1 1.3 2.4 2 4 2s3-.7 4-2",
  "M7.5 9.9c.3-.8.8-1.2 1.4-1.2s1.1.4 1.4 1.2M13.7 9.9c.3-.8.8-1.2 1.4-1.2s1.1.4 1.4 1.2M7.4 13.2h9.2c-.3 2.6-2.2 4.4-4.6 4.4s-4.3-1.8-4.6-4.4Z",
];

const stepClasses = cn(
  "relative flex aspect-square min-w-[24px] cursor-(--glowyx-cursor-action,pointer) items-center justify-center rounded-full border border-(color:--glowyx-feedback-scale-line) bg-background text-foreground",
  "transition-[color,background-color,border-color,box-shadow] duration-150 motion-reduce:transition-none",
  "[@media(hover:hover)]:not-data-checked:not-data-disabled:not-data-readonly:hover:bg-muted",
  "not-data-checked:data-readonly:bg-muted data-readonly:cursor-default data-disabled:cursor-(--glowyx-cursor-disabled,not-allowed)",
  "focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring focus-visible:ring-offset-[length:var(--glowyx-ring-offset,2px)] focus-visible:ring-offset-background",
  "data-checked:border-primary data-checked:bg-primary data-checked:text-primary-foreground data-checked:[print-color-adjust:exact]",
  // In the dark, what is chosen gives a little light.
  "data-checked:shadow-[0_0_1rem_color-mix(in_oklab,var(--primary)_calc(var(--glow-dark,0)*45%),transparent)]",
  "data-checked:forced-color-adjust-none forced-colors:data-checked:border-[Highlight] forced-colors:data-checked:bg-[Highlight] forced-colors:data-checked:text-[HighlightText] forced-colors:data-checked:focus-visible:outline-[CanvasText]",
  "forced-colors:data-disabled:border-[GrayText] forced-colors:data-disabled:text-[GrayText]",
  "forced-colors:data-checked:data-disabled:bg-[GrayText] forced-colors:data-checked:data-disabled:text-[Canvas]",
);

const contentsOnly = (props: { children?: ReactNode }) => <>{props.children}</>;

type IconScaleProps = Omit<FeedbackScaleProps, "scale" | "labels" | "size"> & {
  scale: "thumbs" | "faces";
  size: "sm" | "md";
  labels: FeedbackScaleLabels;
};

/** The thumbs and the faces. */
const IconScale = forwardRef<HTMLDivElement, IconScaleProps>(function IconScale(
  {
    scale,
    size,
    labels,
    value,
    defaultValue = null,
    onValueChange,
    disabled,
    readOnly,
    className,
    ...props
  },
  forwardedRef,
) {
  const root = useRef<HTMLDivElement>(null);
  useImperativeHandle(forwardedRef, () => root.current as HTMLDivElement, []);
  const { key, ref } = useFormReset(root);
  const [current, setCurrent] = useResetValue(key, value, defaultValue);
  const reducedMotion = useReducedMotion();

  const steps: { value: FeedbackValue; label: string | undefined; icon: ReactNode }[] =
    scale === "thumbs"
      ? [
          { value: "up", label: labels.up, icon: <ThumbsUpIcon aria-hidden="true" /> },
          { value: "down", label: labels.down, icon: <ThumbsDownIcon aria-hidden="true" /> },
        ]
      : faces.map((face, i) => ({
          value: i + 1,
          label: labels.faces[i],
          icon: (
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.75"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d={face} />
            </svg>
          ),
        }));

  return (
    <BaseRadioGroup<FeedbackValue | null>
      ref={ref}
      data-slot="feedback-scale"
      data-scale={scale}
      data-size={size}
      className={mergeClassName(
        cn(
          "relative flex w-fit min-w-0 max-w-full items-center gap-2 rounded-full [--glowyx-feedback-scale-line:var(--input)]",
          "aria-invalid:[--glowyx-feedback-scale-line:var(--destructive)] data-invalid:[--glowyx-feedback-scale-line:var(--destructive)]",
          // Forced colours paint over the red.
          "forced-colors:aria-invalid:outline-2 forced-colors:aria-invalid:outline-dashed forced-colors:aria-invalid:outline-offset-4",
          "data-disabled:opacity-50 forced-colors:data-disabled:opacity-100",
        ),
        className,
      )}
      {...(props as Omit<BaseRadioGroup.Props<FeedbackValue | null>, "onValueChange">)}
      disabled={disabled}
      readOnly={readOnly}
      value={current}
      onValueChange={(next, details) => {
        if (next === null) return;
        onValueChange?.(next, details);
        if (details.isCanceled) return;
        setCurrent(next);
        if (reducedMotion) return;
        root.current
          ?.querySelector(`[data-value="${next}"] svg`)
          ?.animate?.(
            [
              { scale: 1 },
              { scale: 1.2, offset: 0.35 },
              { scale: 0.95, offset: 0.7 },
              { scale: 1 },
            ],
            { duration: 300, easing: "ease-out" },
          );
      }}
    >
      {steps.map((step) => (
        // In a Field, Base UI gives every radio the Field's own label and id. This one keeps them to
        // the group.
        <BaseField.Root key={step.value} render={contentsOnly}>
          <BaseRadio.Root
            value={step.value}
            aria-label={step.label}
            data-slot="feedback-scale-step"
            data-value={step.value}
            className={cn(
              stepClasses,
              size === "sm" ? "w-8 after:absolute after:-inset-1.25 after:content-['']" : "w-10",
              // A face fills its circle, a thumb stands in it. By its width alone: with a height in percent as well Safari
              // makes the circle 2px higher than wide.
              scale === "faces"
                ? "[&_svg]:h-auto [&_svg]:w-full"
                : size === "sm"
                  ? "[&_svg]:size-4"
                  : "[&_svg]:size-4.5",
            )}
          >
            {step.icon}
          </BaseRadio.Root>
        </BaseField.Root>
      ))}
    </BaseRadioGroup>
  );
});

/** Eleven numbers side by side are too narrow for a finger on a phone, so there they take two rows. */
const scoreClasses = cn(
  "[&_[data-slot=opinion-scale-half]]:@max-[30rem]:basis-full!",
  "[&_[data-slot=opinion-scale-step]]:after:absolute [&_[data-slot=opinion-scale-step]]:after:-inset-y-0.5 [&_[data-slot=opinion-scale-step]]:after:inset-x-0 [&_[data-slot=opinion-scale-step]]:after:content-['']",
);

/**
 * Thumbs, faces or a score to choose from. A radio group underneath: outside a FeedbackPrompt it is a
 * form control, named by a FieldLabel or an `aria-label`.
 */
export const FeedbackScale = forwardRef<HTMLDivElement, FeedbackScaleProps>(
  function FeedbackScale(props, ref) {
    const prompt = useContext(PromptContext);
    const { onValueChange, onKeyDownCapture, onBlur } = props;
    const {
      scale = "thumbs",
      size = "md",
      labels: ownLabels,
      className,
      ...rest
    }: FeedbackScaleProps = prompt
      ? {
          "aria-labelledby": props["aria-label"] === undefined ? prompt.questionId : undefined,
          ...props,
          scale: prompt.scale,
          size: prompt.size,
          labels: prompt.labels,
          value: prompt.value,
          // Beside its own handlers, or a part that has one would send nothing.
          onValueChange(value, details) {
            let isStopped = false;
            const cancel = () => {
              isStopped = true;
              details.cancel();
            };
            onValueChange?.(value, { event: details.event, cancel });
            if (!isStopped) prompt.change(value, details);
          },
          onKeyDownCapture(event) {
            onKeyDownCapture?.(event);
            prompt.onScaleKey(event);
          },
          onBlur(event) {
            onBlur?.(event);
            prompt.onScaleLeft(event);
          },
        }
      : props;
    if (prompt?.isOver) return null;
    const labels = { ...scaleLabels, ...ownLabels };
    if (scale !== "score") {
      return <IconScale ref={ref} className={className} {...{ scale, size, labels }} {...rest} />;
    }
    return (
      <OpinionScale
        ref={ref}
        size={size}
        startLabel={labels.start}
        endLabel={labels.end}
        className={mergeClassName(scoreClasses, className as OpinionScaleProps["className"])}
        {...(rest as OpinionScaleProps)}
      />
    );
  },
);

export type FeedbackCommentProps = Omit<PartProps<"div">, "children">;

/** The second question, with tags and a text box. It is there once an answer asks for it. */
export const FeedbackComment = forwardRef<HTMLDivElement, FeedbackCommentProps>(
  function FeedbackComment(props, ref) {
    const prompt = usePrompt("FeedbackComment");
    const { followUp, labels, isSending, tags, comment, size } = prompt;
    const id = useId();
    const drawn = usePart(
      "div",
      "feedback-comment",
      cn(
        // The width is held within, or the whole would fit beside the buttons and push them down.
        "flex w-full min-w-0 basis-full flex-col gap-3 [&>*]:max-w-lg",
        "transition-opacity duration-150 starting:opacity-0 motion-reduce:transition-none",
      ),
      {
        ...props,
        children: followUp && (
          <>
            <label
              id={`${id}-question`}
              htmlFor={id}
              data-slot="feedback-comment-question"
              className={cn(
                "wrap-break-word font-medium",
                size === "sm" ? "text-[0.8125rem]/5" : "text-sm",
              )}
            >
              {followUp.question}
            </label>
            {followUp.tags && followUp.tags.length > 0 && (
              <ChoiceChips
                multiple
                size={size}
                aria-labelledby={`${id}-question`}
                readOnly={isSending}
                value={tags}
                onValueChange={prompt.setTags}
              >
                {followUp.tags.map((tag) => (
                  <ChoiceChip key={valueOfTag(tag)} value={valueOfTag(tag)}>
                    {typeof tag === "string" ? tag : tag.label}
                  </ChoiceChip>
                ))}
              </ChoiceChips>
            )}
            <Textarea
              id={id}
              autoGrow
              className={cn("max-h-60", size === "sm" && "min-h-16")}
              placeholder={followUp.placeholder ?? labels.placeholder}
              readOnly={isSending}
              value={comment}
              onChange={(event) => prompt.setComment(event.target.value)}
              onKeyDown={(event) => {
                if (!isSubmitKey(event, "mod-enter")) return;
                event.preventDefault();
                prompt.send();
              }}
            />
            <Button
              type="button"
              size="sm"
              loading={isSending}
              onClick={prompt.send}
              className="self-start"
            >
              {prompt.hasFailed ? labels.retry : labels.send}
            </Button>
          </>
        ),
      },
      ref as ForwardedRef<HTMLElement>,
    );
    return followUp && !prompt.isOver ? drawn : null;
  },
);

export type FeedbackThanksProps = PartProps<"div">;

/** A tick and a line, once an answer has arrived. After a comment it stands in place of the rest. */
export const FeedbackThanks = forwardRef<HTMLDivElement, FeedbackThanksProps>(
  function FeedbackThanks({ children, ...props }, ref) {
    const { isFloating, isOver, isThanked, questionId, size, thanks } = usePrompt("FeedbackThanks");
    const line = (
      <InlineMessage tone="success" size={size}>
        {children ?? thanks}
      </InlineMessage>
    );
    const drawn = usePart(
      "div",
      "feedback-thanks",
      cn(
        "flex min-w-0 rounded-md transition-opacity duration-150 starting:opacity-0 motion-reduce:transition-none",
        "focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring focus-visible:ring-offset-4 focus-visible:ring-offset-background",
        // Clear of the cross.
        isFloating && isOver && "me-9",
      ),
      {
        ...props,
        children:
          isFloating && isOver ? (
            // The card is named by it now, as the question has gone.
            <FloatingCardTitle id={questionId}>{line}</FloatingCardTitle>
          ) : (
            line
          ),
      },
      ref as ForwardedRef<HTMLElement>,
      // Takes the focus from the button that went, but is no stop of the Tab key.
      { tabIndex: isOver ? -1 : undefined },
    );
    return isOver || isThanked ? drawn : null;
  },
);
