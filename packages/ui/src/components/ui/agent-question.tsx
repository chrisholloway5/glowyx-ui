"use client";

import { cn } from "cn";
import { ArrowLeftIcon } from "lucide-react";
import {
  createContext,
  type FormEvent,
  type ForwardedRef,
  forwardRef,
  type KeyboardEvent,
  type ReactNode,
  type RefObject,
  useContext,
  useEffect,
  useId,
  useRef,
  useState,
} from "react";
import { useAnnounce } from "../../hooks/use-announce.js";
import { useControllableState } from "../../hooks/use-controllable-state.js";
import { DocumentOrder, useDocumentOrder, useOrderLookup } from "../../hooks/use-document-order.js";
import { useFocusHandover } from "../../hooks/use-focus-handover.js";
import { useMergedRefs } from "../../hooks/use-merged-refs.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { isSubmitKey } from "../../lib/submit-key.js";
import { Badge } from "./badge.js";
import { Button } from "./button.js";
import { CheckboxGroup } from "./checkbox.js";
import {
  CheckboxCard,
  ChoiceCardDescription,
  type ChoiceCardOwnProps,
  ChoiceCardTitle,
  RadioCard,
} from "./choice-card.js";
import { RadioGroup } from "./radio-group.js";

/** Where a question stands. The last two leave a receipt and nothing to press. */
export type AgentQuestionStatus = "open" | "sending" | "answered" | "skipped";

export interface AgentQuestionAnswer {
  /** The values of the options that are chosen. */
  values: readonly string[];
  /** What somebody wrote in AgentQuestionOther, or `null` while that isn't chosen. */
  other: string | null;
}

/** An answer for each question, by its `name`. */
export type AgentQuestionAnswers = Readonly<Record<string, AgentQuestionAnswer>>;

/** The words an AgentQuestion writes itself. */
export interface AgentQuestionLabels {
  /** The name of the whole, for screen readers. Default "Question from the assistant". */
  name: string;
  /** What a screen reader says when it appears. Default "The assistant has a question". */
  appeared: string;
  /** The place among several questions. Default "2 of 3". */
  step: (number: number, count: number) => string;
  /** The same for a screen reader, before the title. Default "Question 2 of 3". */
  position: (number: number, count: number) => string;
  /** Default "Back". */
  back: string;
  /** Default "Next". */
  next: string;
  /** Default "Send". */
  send: string;
  /** Default "Skip". */
  skip: string;
  /** The tag of an option with `recommended`. Default "Recommended". */
  recommended: string;
  /** The title of AgentQuestionOther. Default "Something else". */
  other: string;
  /** The name of its text field, and what stands in it while it is empty. Default "Write your answer". */
  write: string;
  /** The error of a question without an answer. Default "Choose an answer." */
  missing: string;
  /** The error of AgentQuestionOther without a word in it. Default "Write your answer, or choose another." */
  empty: string;
  /** Shown when it couldn't be sent. Default "That couldn't be sent. Your answer is still here." */
  failed: string;
  /** The receipt of a question that nobody answered. Default "No answer". */
  noAnswer: string;
}

const english: AgentQuestionLabels = {
  name: "Question from the assistant",
  appeared: "The assistant has a question",
  step: (number, count) => `${number} of ${count}`,
  position: (number, count) => `Question ${number} of ${count}`,
  back: "Back",
  next: "Next",
  send: "Send",
  skip: "Skip",
  recommended: "Recommended",
  other: "Something else",
  write: "Write your answer",
  missing: "Choose an answer.",
  empty: "Write your answer, or choose another.",
  failed: "That couldn't be sent. Your answer is still here.",
  noAnswer: "No answer",
};

const KIND = "agent-question";
/** Stands for AgentQuestionOther among the values of the options. */
const OTHER = "glowyx:other";
const none: AgentQuestionAnswer = { values: [], other: null };

const answered = ({ values, other }: AgentQuestionAnswer) => values.length > 0 || !!other?.trim();

/** What others know of a question. */
interface QuestionData {
  required: boolean;
  titleId: string;
}

type Problem = "missing" | "empty";

const problemOf = (answer: AgentQuestionAnswer, required: boolean): Problem | undefined => {
  if (answer.other !== null && !answer.other.trim()) return "empty";
  return required && !answered(answer) ? "missing" : undefined;
};

interface Question {
  labels: AgentQuestionLabels;
  status: AgentQuestionStatus;
  answers: AgentQuestionAnswers;
  answer: (name: string, answer: AgentQuestionAnswer, done?: boolean) => void;
  step: number;
  goTo: (step: number) => void;
  wrong: { name: string; problem: Problem } | null;
  /** Skips, when that is possible. */
  skip: (() => void) | undefined;
  /** Whether it is the skipping that is on its way. */
  isSkipping: boolean;
}

const QuestionContext = createContext<Question | null>(null);

function useQuestion(part: string): Question {
  const question = useContext(QuestionContext);
  if (!question) throw new Error(`Glowyx UI: ${part} has no AgentQuestion around it.`);
  return question;
}

const isClosed = (status: AgentQuestionStatus) => status === "answered" || status === "skipped";

export interface AgentQuestionOwnProps {
  /**
   * Called with the answers, by the `name` of their question. Return a promise, and it shows that it
   * is sending until that settles. With `false` or a rejection it stays open and keeps the answers.
   */
  onAnswer?: ((answers: AgentQuestionAnswers) => unknown) | undefined;
  /**
   * Called when somebody would rather not answer: tell the agent. A promise works as in `onAnswer`.
   * Without it, or with a question that is `required`, there is no Skip.
   */
  onSkip?: (() => unknown) | undefined;
  /**
   * Where the question stands, when you keep it yourself. Without it, it closes by itself once it is
   * answered or skipped.
   */
  status?: AgentQuestionStatus | undefined;
  /** The answers, when you keep them yourself. */
  value?: AgentQuestionAnswers | undefined;
  /** The answers to begin with, also those of an old question that shows as a receipt. */
  defaultValue?: AgentQuestionAnswers | undefined;
  /** Called at each change, as for a draft. */
  onValueChange?: ((value: AgentQuestionAnswers) => void) | undefined;
  /** Which of several questions shows, from 0, when you keep it yourself. */
  step?: number | undefined;
  /** The question to begin with. Default `0`. */
  defaultStep?: number | undefined;
  /** Called when another question shows. */
  onStepChange?: ((step: number) => void) | undefined;
  /** `"card"` stands in the chat, `"bar"` in place of the prompt. Default `"card"`. */
  variant?: "card" | "bar" | undefined;
  /**
   * Goes on as soon as an option is pressed. Arrow keys only choose, and Send stays for them. Not for
   * `multiple`, nor for a choice that can't be taken back. Default `false`.
   */
  sendOnSelect?: boolean | undefined;
  /** What went wrong while sending, in place of the words in `labels`. */
  error?: ReactNode | undefined;
  /** Stands below a skipped question: say why, if the assistant went on alone. Default `"Skipped"`. */
  skippedLabel?: ReactNode | undefined;
  /** The other words it writes itself, for another language. */
  labels?: Partial<AgentQuestionLabels> | undefined;
}

export type AgentQuestionProps = AgentQuestionOwnProps &
  Omit<PartProps<"div">, keyof AgentQuestionOwnProps>;

const variantClasses = {
  card: "rounded-(--glowyx-agent-question-radius,--theme(--radius-xl)) border border-border bg-card p-(--glowyx-agent-question-pad,--spacing(4)) text-card-foreground shadow-foreground/6 shadow-xs",
  // It hides what is written behind it, so it never covers more than most of the window.
  bar: "max-h-[75dvh] overflow-y-auto overscroll-contain rounded-(--glowyx-agent-question-radius,--theme(--radius-xl)) border border-input bg-card p-(--glowyx-agent-question-pad,--spacing(3)) text-card-foreground shadow-[shadow:var(--popup-shadow,0_12px_32px_oklch(0.18_0.02_265_/_0.2))]",
};

const receiptClasses = "border-border border-s-2 ps-3";
const askedClasses = "m-0 font-normal text-muted-foreground wrap-anywhere";
const replyClasses = "m-0 flex flex-col text-foreground wrap-anywhere";
const noReply = "text-muted-foreground italic";

/**
 * A question from the assistant, with AgentQuestionItems and an AgentQuestionActions in it. Several
 * show one at a time. Once it is answered or skipped, a receipt stands in its place.
 */
export const AgentQuestion = forwardRef<HTMLElement, AgentQuestionProps>(
  function AgentQuestion(props, ref) {
    return (
      <DocumentOrder kinds={[KIND]}>
        <Frame {...props} forwardedRef={ref} />
      </DocumentOrder>
    );
  },
);

/** Its root, which has to stand inside the order it reads. */
function Frame({
  onAnswer,
  onSkip,
  status: asked,
  value,
  defaultValue = {},
  onValueChange,
  step: stepProp,
  defaultStep = 0,
  onStepChange,
  variant = "card",
  sendOnSelect = false,
  error,
  skippedLabel = "Skipped",
  labels: ownLabels,
  children,
  forwardedRef,
  ...props
}: AgentQuestionProps & { forwardedRef: ForwardedRef<HTMLElement> }) {
  const labels = { ...english, ...ownLabels };
  const { items } = useOrderLookup<QuestionData>(KIND);
  const [answers, setAnswers] = useControllableState<AgentQuestionAnswers>({
    value,
    defaultValue,
    onValueChange,
  });
  const [stepNow, setStep] = useControllableState({
    value: stepProp,
    defaultValue: defaultStep,
    onValueChange: onStepChange,
    name: "step",
  });
  // A question may have gone since. On a server nobody knows yet how many there are.
  const step = Math.max(0, items.length > 0 ? Math.min(stepNow, items.length - 1) : stepNow);

  const [closed, setClosed] = useState<"answered" | "skipped" | null>(null);
  const [pending, setPending] = useState<"answered" | "skipped" | null>(null);
  const [failed, setFailed] = useState(false);
  const [wrong, setWrong] = useState<Question["wrong"]>(null);
  const settled = asked ?? closed ?? "open";
  const status = pending && !isClosed(settled) ? "sending" : settled;
  const isDone = isClosed(status);

  const root = useRef<HTMLElement>(null);
  const ref = useMergedRefs(forwardedRef, root);
  // The controls take the focus with them. The receipt has it then, and is read.
  useFocusHandover(root, isDone, () => root.current);

  const { announce, region } = useAnnounce();
  useEffect(() => {
    if (!isDone) announce(labels.appeared);
  }, [isDone, announce, labels.appeared]);

  /** Where the focus goes once the question that has it shows. A new object asks again. */
  const [target, setTarget] = useState<{ titleId: string; to?: Problem | undefined } | null>(null);
  useEffect(() => {
    if (!target) return;
    const title = root.current?.querySelector<HTMLElement>(`[id="${target.titleId}"]`);
    const item = title?.closest("[data-slot=agent-question-item]");
    const control = target.to
      ? item?.querySelector<HTMLElement>(
          target.to === "empty" ? "textarea" : "[role=radio][tabindex='0'],[role=checkbox]",
        )
      : undefined;
    (control ?? title)?.focus();
  }, [target]);

  const goTo = (next: number) => {
    const item = items[next];
    if (!item?.data) return;
    setStep(next);
    setTarget({ titleId: item.data.titleId });
  };

  const isBusy = useRef(false);
  const deliver = (kind: "answered" | "skipped", send: () => unknown) => {
    // A second press comes before the first one has rendered.
    if (isBusy.current || status !== "open") return;
    const end = (ok: boolean) => {
      isBusy.current = false;
      setPending(null);
      setFailed(!ok);
      if (ok) setClosed(kind);
    };
    const result = send();
    if (typeof (result as PromiseLike<unknown> | undefined)?.then !== "function") {
      end(result !== false);
      return;
    }
    isBusy.current = true;
    setPending(kind);
    setFailed(false);
    Promise.resolve(result).then(
      (answer) => end(answer !== false),
      (error: unknown) => {
        end(false);
        // As without us: whoever watches for errors that nobody caught hears of it.
        throw error;
      },
    );
  };

  /** What the main button does: the next question, or all of them on their way. */
  const goOn = (all: AgentQuestionAnswers) => {
    const isLast = step >= items.length - 1;
    const wrongs = (isLast ? items : items.slice(step, step + 1)).flatMap(({ id, index, data }) => {
      const problem = problemOf(all[id] ?? none, data?.required ?? false);
      return problem ? [{ name: id, index, problem }] : [];
    });
    const current = items[step];
    // Nothing at all is no answer: that is what Skip is for.
    if (
      isLast &&
      wrongs.length === 0 &&
      current &&
      !items.some(({ id }) => answered(all[id] ?? none))
    )
      wrongs.push({ name: current.id, index: step, problem: "missing" });
    // The one that people look at comes first.
    const first = wrongs.find(({ index }) => index === step) ?? wrongs[0];
    if (first) {
      setWrong(first);
      setStep(first.index);
      const titleId = items[first.index]?.data?.titleId;
      if (titleId) setTarget({ titleId, to: first.problem });
      return;
    }
    setWrong(null);
    if (!isLast) {
      goTo(step + 1);
      return;
    }
    const clean = Object.fromEntries(
      items.map(({ id }) => {
        const { values, other } = all[id] ?? none;
        return [id, { values: [...values], other: other === null ? null : other.trim() }];
      }),
    );
    deliver("answered", () => onAnswer?.(clean));
  };

  const answer: Question["answer"] = (name, next, done) => {
    if (status !== "open") return;
    const all = { ...answers, [name]: next };
    setAnswers((last) => ({ ...last, [name]: next }));
    if (wrong?.name === name) setWrong(null);
    if (done && sendOnSelect) goOn(all);
  };

  const canSkip = onSkip !== undefined && !items.some(({ data }) => data?.required);
  const context: Question = {
    labels,
    status,
    answers,
    answer,
    step,
    goTo,
    wrong,
    skip: canSkip ? () => deliver("skipped", onSkip) : undefined,
    isSkipping: pending === "skipped",
  };
  const problem = error ?? (failed ? labels.failed : null);

  return usePart(
    "div",
    "agent-question",
    cn(
      "relative flex w-full min-w-0 flex-col text-sm",
      isDone
        ? [
            status === "skipped" ? "gap-0.5" : "gap-2",
            receiptClasses,
            "focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
          ]
        : variantClasses[variant],
    ),
    {
      ...props,
      children: (
        <QuestionContext.Provider value={context}>
          {isDone ? (
            <>
              {children}
              {status === "skipped" && (
                <p data-slot="agent-question-skipped" className="m-0 text-foreground">
                  {skippedLabel}
                </p>
              )}
            </>
          ) : (
            <form
              data-slot="agent-question-form"
              noValidate
              className="m-0 flex min-w-0 flex-col gap-4"
              onSubmit={(event: FormEvent<HTMLFormElement>) => {
                // A form in a dialog that an option opened bubbles up to here, in React.
                if (event.target !== event.currentTarget) return;
                event.preventDefault();
                // React hands it on to a form around a dialog that this stands in.
                event.stopPropagation();
                goOn(answers);
              }}
            >
              {children}
              {problem != null && problem !== false && (
                <p
                  role="alert"
                  data-slot="agent-question-failure"
                  className="m-0 text-destructive wrap-break-word forced-colors:font-semibold"
                >
                  {problem}
                </p>
              )}
            </form>
          )}
          {region}
        </QuestionContext.Provider>
      ),
    },
    ref as ForwardedRef<HTMLElement>,
    {
      role: "group",
      "aria-label": labels.name,
      "aria-busy": status === "sending" || undefined,
      "data-status": status,
      "data-variant": variant,
      tabIndex: isDone ? -1 : undefined,
    },
  );
}

interface Item {
  multiple: boolean;
  answer: AgentQuestionAnswer;
  /** Chooses AgentQuestionOther with these words. */
  write: (text: string) => void;
  /** The words, also while another option is chosen. */
  text: string;
  errorId: string | undefined;
}

const ItemContext = createContext<Item | null>(null);

function useItem(part: string): Item {
  const item = useContext(ItemContext);
  if (!item) throw new Error(`Glowyx UI: ${part} has no AgentQuestionItem around it.`);
  return item;
}

export interface AgentQuestionItemOwnProps {
  /** What the answers call it. No two in one AgentQuestion have the same. */
  name: string;
  /** The question. */
  title: ReactNode;
  /** What helps to answer it, such as why the assistant asks. */
  description?: ReactNode | undefined;
  /** Lets people choose several. Default `false`. */
  multiple?: boolean | undefined;
  /** Whether it has to be answered. There is no Skip then. Default `false`. */
  required?: boolean | undefined;
}

export type AgentQuestionItemProps = AgentQuestionItemOwnProps &
  Omit<PartProps<"div">, keyof AgentQuestionItemOwnProps>;

/** One question, with its AgentQuestionOptions. In the receipt it is the question and the answer. */
export const AgentQuestionItem = forwardRef<HTMLElement, AgentQuestionItemProps>(
  function AgentQuestionItem(
    { name, title, description, multiple = false, required = false, children, ...props },
    forwardedRef,
  ) {
    const question = useQuestion("AgentQuestionItem");
    const { labels, status, step } = question;
    const id = useId();
    const titleId = `${id}title`;
    const place = useDocumentOrder<QuestionData>({
      kind: KIND,
      id: name,
      data: { required, titleId },
    });
    const count = useOrderLookup(KIND).items.length;
    const ref = useMergedRefs(forwardedRef, place.ref);
    const answer = question.answers[name] ?? none;
    const [kept, setKept] = useState("");
    const text = answer.other ?? kept;
    /** Whether the last choice came from the arrow keys, which choose on their way past. */
    const isPassing = useRef(false);

    const isDone = isClosed(status);
    const isCurrent = place.index === step;
    const problem = question.wrong?.name === name ? question.wrong.problem : undefined;
    const errorId = problem && `${id}error`;
    const hasDescription = description != null && description !== false;

    const choose = (values: readonly string[]) => {
      const isOther = values.includes(OTHER);
      // Those it began with, too.
      setKept(text);
      question.answer(
        name,
        { values: values.filter((value) => value !== OTHER), other: isOther ? text : null },
        !multiple && !isOther && !isPassing.current,
      );
    };
    const chosen = answer.other === null ? answer.values : [...answer.values, OTHER];
    const item: Item = {
      multiple,
      answer,
      text,
      errorId,
      write: (next) => {
        setKept(next);
        question.answer(name, { values: multiple ? answer.values : [], other: next });
      },
    };
    const group = {
      "aria-labelledby": titleId,
      "aria-describedby": cn(hasDescription && `${id}hint`, errorId) || undefined,
      "aria-invalid": problem ? true : undefined,
      className: "gap-2",
    };

    return usePart(
      "div",
      "agent-question-item",
      cn("min-w-0 flex-col gap-3", isDone || isCurrent ? "flex" : "hidden"),
      {
        ...props,
        children: (
          <ItemContext.Provider value={item}>
            {status === "skipped" ? (
              <p data-slot="agent-question-asked" className={askedClasses}>
                {title}
              </p>
            ) : isDone ? (
              <dl data-slot="agent-question-receipt-item" className="m-0">
                <dt data-slot="agent-question-asked" className={askedClasses}>
                  {title}
                </dt>
                <dd data-slot="agent-question-reply" className={replyClasses}>
                  {answered(answer) ? (
                    children
                  ) : (
                    <span data-slot="agent-question-no-reply" className={noReply}>
                      {labels.noAnswer}
                    </span>
                  )}
                </dd>
              </dl>
            ) : (
              <>
                <div data-slot="agent-question-header" className="flex flex-col gap-1">
                  <div
                    id={titleId}
                    data-slot="agent-question-title"
                    tabIndex={-1}
                    className="relative rounded-sm font-medium text-base leading-snug wrap-break-word focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-card"
                  >
                    {count > 1 && (
                      <span data-slot="agent-question-position" className="sr-only">
                        {labels.position(place.index + 1, count)}
                      </span>
                    )}{" "}
                    <span>{title}</span>
                  </div>
                  {hasDescription && (
                    <div
                      id={`${id}hint`}
                      data-slot="agent-question-description"
                      className="text-muted-foreground wrap-break-word"
                    >
                      {description}
                    </div>
                  )}
                </div>
                {multiple ? (
                  <CheckboxGroup
                    {...group}
                    value={chosen as string[]}
                    onValueChange={(values) => choose(values)}
                  >
                    {children}
                  </CheckboxGroup>
                ) : (
                  <RadioGroup<string | null>
                    {...group}
                    // Not on the group of checkboxes: its role has no such state.
                    aria-required={required || undefined}
                    value={chosen[0] ?? null}
                    readOnly={status === "sending"}
                    onValueChange={(value) => choose(value === null ? [] : [value])}
                    onKeyDownCapture={({ key }) => {
                      isPassing.current = key !== " ";
                    }}
                    onPointerDownCapture={() => {
                      isPassing.current = false;
                    }}
                  >
                    {children}
                  </RadioGroup>
                )}
                {problem && (
                  <p
                    id={errorId}
                    data-slot="agent-question-error"
                    className="m-0 text-destructive wrap-break-word forced-colors:font-semibold"
                  >
                    {labels[problem]}
                  </p>
                )}
              </>
            )}
          </ItemContext.Provider>
        ),
      },
      ref as ForwardedRef<HTMLElement>,
      { "data-name": name, hidden: !isDone && !isCurrent ? true : undefined },
    );
  },
);

/** A radio button or a checkbox as a row, whichever its question takes. */
function Row({
  value,
  forwardedRef,
  ...props
}: ChoiceCardOwnProps & { value: string; forwardedRef?: ForwardedRef<HTMLElement> }) {
  const { status } = useQuestion("AgentQuestionOption");
  const { multiple } = useItem("AgentQuestionOption");
  const Card = multiple ? CheckboxCard : RadioCard;
  return (
    <Card
      {...props}
      ref={forwardedRef as RefObject<HTMLElement>}
      value={value}
      size="sm"
      readOnly={status === "sending"}
      className={cn("text-sm", props.className)}
    />
  );
}

export interface AgentQuestionOptionProps extends Pick<ChoiceCardOwnProps, "className" | "style"> {
  /** What the answer holds when it is chosen. */
  value: string;
  /** What people read, here and in the receipt. */
  title: ReactNode;
  /** What it means to choose it. */
  description?: ReactNode | undefined;
  /** Puts a tag on it. It is never chosen beforehand. Default `false`. */
  recommended?: boolean | undefined;
  /** A small picture, a piece of code or a table below the words, to compare by. */
  preview?: ReactNode | undefined;
}

/** One answer to choose. The ref is that of its radio button or its checkbox. */
export const AgentQuestionOption = forwardRef<HTMLElement, AgentQuestionOptionProps>(
  function AgentQuestionOption(
    { value, title, description, recommended = false, preview, ...props },
    ref,
  ) {
    const { labels, status } = useQuestion("AgentQuestionOption");
    const { answer } = useItem("AgentQuestionOption");
    if (isClosed(status)) {
      return answer.values.includes(value) ? (
        <span data-slot="agent-question-chosen">{title}</span>
      ) : null;
    }
    return (
      <Row {...props} value={value} forwardedRef={ref}>
        <ChoiceCardTitle className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <span data-slot="agent-question-option-title" className="min-w-0">
            {title}
          </span>{" "}
          {recommended && <Badge variant="outline">{labels.recommended}</Badge>}
        </ChoiceCardTitle>
        {description != null && description !== false && (
          <ChoiceCardDescription>{description}</ChoiceCardDescription>
        )}
        {preview != null && preview !== false && (
          <div
            data-slot="agent-question-preview"
            // The third row, whatever a card without a description says.
            className="wrap-anywhere col-start-3 row-start-3! row-end-4! mt-2 min-w-0 self-start rounded-md border border-border bg-muted p-2 text-foreground"
          >
            {preview}
          </div>
        )}
      </Row>
    );
  },
);

export interface AgentQuestionOtherProps extends Pick<ChoiceCardOwnProps, "className" | "style"> {
  /** What people read beside the choice. Default: `other` of the `labels`. */
  title?: ReactNode | undefined;
  /** What stands in the empty field. Default: `write` of the `labels`. */
  placeholder?: string | undefined;
}

/**
 * An answer in one's own words. A press into the field or writing chooses it, and the words stay when another option is chosen.
 * The ref is that of the text field, which grows with its text.
 */
export const AgentQuestionOther = forwardRef<HTMLTextAreaElement, AgentQuestionOtherProps>(
  function AgentQuestionOther({ title, placeholder, ...props }, ref) {
    const { labels, status } = useQuestion("AgentQuestionOther");
    const { answer, text, write, errorId } = useItem("AgentQuestionOther");
    if (isClosed(status)) {
      return answer.other?.trim() ? (
        <span data-slot="agent-question-chosen" className="whitespace-pre-wrap">
          {answer.other.trim()}
        </span>
      ) : null;
    }
    const line =
      "col-start-1 row-start-1 m-0 min-h-7 w-full min-w-0 whitespace-pre-wrap border-0 p-0 py-1 font-normal text-base leading-5 wrap-anywhere md:text-sm";
    const isEmpty = answer.other !== null && errorId !== undefined;
    return (
      <Row {...props} value={OTHER}>
        <ChoiceCardTitle>{title ?? labels.other}</ChoiceCardTitle>
        <ChoiceCardDescription
          render={<div />}
          className="grid border-input border-b focus-within:border-ring focus-within:shadow-[0_1px_0_0_var(--ring)] has-aria-invalid:border-destructive forced-colors:focus-within:border-b-2"
        >
          {/* The same words, unseen: the row is as high as they are, in every browser. */}
          <span
            aria-hidden="true"
            data-slot="agent-question-measure"
            className={cn(line, "invisible")}
          >
            {`${text} `}
          </span>
          <textarea
            ref={ref}
            data-slot="agent-question-input"
            rows={1}
            value={text}
            readOnly={status === "sending"}
            aria-label={labels.write}
            aria-invalid={isEmpty || undefined}
            aria-describedby={isEmpty ? errorId : undefined}
            placeholder={placeholder ?? labels.write}
            className={cn(
              line,
              "resize-none overflow-hidden bg-transparent text-foreground focus-visible:outline-hidden placeholder:text-muted-foreground",
            )}
            onChange={(event) => write(event.currentTarget.value)}
            onClick={() => {
              if (answer.other === null) write(text);
            }}
            onKeyDown={(event: KeyboardEvent<HTMLTextAreaElement>) => {
              // At the end of the text an arrow key would go on to the next option and choose it.
              if (/^(Arrow|Home|End)/.test(event.key)) event.stopPropagation();
              if (!isSubmitKey(event)) return;
              event.preventDefault();
              // Or what is chosen would be sent, and not the words that somebody is looking at.
              if (answer.other === null && text.trim()) write(text);
              else event.currentTarget.form?.requestSubmit();
            }}
          />
        </ChoiceCardDescription>
      </Row>
    );
  },
);

export type AgentQuestionActionsProps = PartProps<"div">;

/** Back, the place among several questions, Skip, and Next or Send. Children stand before Skip. */
export const AgentQuestionActions = forwardRef<HTMLElement, AgentQuestionActionsProps>(
  function AgentQuestionActions({ children, ...props }, ref) {
    const { labels, status, step, goTo, skip, isSkipping } = useQuestion("AgentQuestionActions");
    const count = useOrderLookup(KIND).items.length;
    const isSending = status === "sending";
    const isLast = step >= count - 1;
    const element = usePart(
      "div",
      "agent-question-actions",
      "flex min-w-0 flex-wrap items-center gap-2",
      {
        ...props,
        children: (
          <>
            {step > 0 && (
              <Button
                variant="ghost"
                size="sm"
                disabled={isSending}
                className="-ms-2 px-2.5"
                onClick={() => goTo(step - 1)}
              >
                <ArrowLeftIcon
                  aria-hidden="true"
                  data-slot="agent-question-back-icon"
                  className="rtl:rotate-180"
                />
                <span>{labels.back}</span>
              </Button>
            )}
            {count > 1 && (
              <span
                aria-hidden="true"
                data-slot="agent-question-step"
                className="text-muted-foreground tabular-nums"
              >
                {labels.step(step + 1, count)}
              </span>
            )}
            <div
              data-slot="agent-question-buttons"
              className="ms-auto flex min-w-0 flex-wrap items-center justify-end gap-2"
            >
              {children}
              {skip && (
                <Button
                  variant="ghost"
                  size="sm"
                  disabled={isSending && !isSkipping}
                  loading={isSkipping}
                  onClick={skip}
                >
                  <span>{labels.skip}</span>
                </Button>
              )}
              <Button
                type="submit"
                size="sm"
                disabled={isSkipping}
                loading={isSending && !isSkipping}
              >
                <span>{isLast ? labels.send : labels.next}</span>
              </Button>
            </div>
          </>
        ),
      },
      ref as ForwardedRef<HTMLElement>,
    );
    return isClosed(status) ? null : element;
  },
);

export interface AgentQuestionReceiptOwnProps {
  /** The questions with their answers. Several to one question are a list. `null` is no answer. */
  items: readonly {
    question: ReactNode;
    answer: ReactNode | readonly ReactNode[];
  }[];
  /** Stands for an answer that isn't there. Default `"No answer"`. */
  noAnswerLabel?: string | undefined;
}

export type AgentQuestionReceiptProps = AgentQuestionReceiptOwnProps &
  Omit<PartProps<"dl">, keyof AgentQuestionReceiptOwnProps | "children">;

/** What was asked and answered, from your own records: for a chat that is opened again. */
export const AgentQuestionReceipt = forwardRef<HTMLElement, AgentQuestionReceiptProps>(
  function AgentQuestionReceipt({ items, noAnswerLabel = english.noAnswer, ...props }, ref) {
    return usePart(
      "dl",
      "agent-question-receipt",
      cn("m-0 flex min-w-0 flex-col gap-2 text-sm", receiptClasses),
      {
        ...props,
        children: items.map(({ question, answer }, index) => {
          const all: readonly ReactNode[] = Array.isArray(answer) ? answer : [answer];
          const given = all.filter((one) => one != null && one !== false && one !== "");
          return (
            // biome-ignore lint/suspicious/noArrayIndexKey: a record that never changes its order
            <div key={index} data-slot="agent-question-receipt-item" className="min-w-0">
              <dt data-slot="agent-question-asked" className={askedClasses}>
                {question}
              </dt>
              {given.length > 0 ? (
                given.map((one, place) => (
                  <dd
                    // biome-ignore lint/suspicious/noArrayIndexKey: as above
                    key={place}
                    data-slot="agent-question-reply"
                    className={replyClasses}
                  >
                    {one}
                  </dd>
                ))
              ) : (
                <dd data-slot="agent-question-reply" className={cn("m-0", noReply)}>
                  {noAnswerLabel}
                </dd>
              )}
            </div>
          );
        }),
      },
      ref,
    );
  },
);
