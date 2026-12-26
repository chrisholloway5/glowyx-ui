"use client";

import { Field as BaseField } from "@base-ui/react/field";
import { cn } from "cn";
import {
  Children,
  type ComponentPropsWithoutRef,
  cloneElement,
  createContext,
  type ForwardedRef,
  forwardRef,
  isValidElement,
  type KeyboardEvent,
  type ReactElement,
  type ReactNode,
  useContext,
  useEffect,
  useId,
  useReducer,
  useRef,
  useState,
} from "react";
import { useAnnounce } from "../../hooks/use-announce.js";
import { useControllableState } from "../../hooks/use-controllable-state.js";
import { useHydrated } from "../../hooks/use-hydrated.js";
import { useIsomorphicLayoutEffect } from "../../hooks/use-isomorphic-layout-effect.js";
import { useMergedRefs } from "../../hooks/use-merged-refs.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { useStableCallback } from "../../hooks/use-stable-callback.js";
import { mergeClassName } from "../../lib/merge-class-name.js";
import { tabbableIn } from "../../lib/tabbable.js";
import { typeOf } from "../../lib/unwrap-element.js";
import { Button } from "./button.js";
import { Field, FieldDescription, type FieldDescriptionProps, FieldError } from "./field.js";
import { Progress } from "./progress.js";

/** What the control of a question gives: plain JSON, so that it can be stored. */
export type FlowAnswer = string | number | boolean | null | readonly string[];

/** The answers by the names of their questions. One that nobody has given isn't there. */
export type FlowAnswers = Readonly<Record<string, FlowAnswer | undefined>>;

export interface QuestionFlowLabels {
  back: string;
  next: string;
  /** The button of the last question. */
  finish: string;
  /** Names the line of FlowProgress. */
  progress: string;
  /** Where people are. `isExact` is false while the answers can still change the count. */
  place: (place: { number: number; count: number; isExact: boolean }) => string;
  required: string;
  /** The message when `onComplete` fails, with what it was rejected with. */
  failed: (error: unknown) => string;
}

const englishLabels: QuestionFlowLabels = {
  back: "Back",
  next: "Next",
  finish: "Send",
  progress: "Progress",
  place: ({ number, count, isExact }) => `Question ${number} of ${isExact ? "" : "about "}${count}`,
  required: "Answer this question to go on.",
  failed: () => "That didn't get through. Try again.",
};

type Size = "md" | "lg";
type Align = "start" | "center";

export interface QuestionFlowOwnProps {
  /** The answers, when you keep them yourself. */
  answers?: FlowAnswers | undefined;
  /** The answers at the start, for people who come back. Default: none. */
  defaultAnswers?: FlowAnswers | undefined;
  /** Runs at each answer, with all of them, also those that are off the path by now. */
  onAnswersChange?: ((answers: FlowAnswers) => void) | undefined;
  /** The name of the question that shows, when you keep it yourself. */
  step?: string | undefined;
  /** The question to begin with. Default: the first. */
  defaultStep?: string | undefined;
  /** Runs with the name of the question people come to. */
  onStepChange?: ((step: string) => void) | undefined;
  /**
   * Gets the answers of the questions on the path. While its promise runs the button is busy, and when it is
   * rejected the message stays at the last question. Without it, the last button sends the form.
   */
  onComplete?: ((answers: FlowAnswers) => void | Promise<void>) | undefined;
  /** Stands in the place of the questions once `onComplete` is through. */
  done?: ReactNode | undefined;
  /** Goes on by itself 300 ms after a press on one choice of several. Default `true`. */
  autoAdvance?: boolean | undefined;
  /** Gives each choice card a letter that chooses it. Default `true`. */
  letters?: boolean | undefined;
  /** Makes the browser's Back go to the question before. Default `false`. */
  history?: boolean | undefined;
  /** How the next question comes in. With reduced motion it never slides. Default `"slide"`. */
  animation?: "slide" | "fade" | "none" | undefined;
  /** How large the question is written. Default `"md"`. */
  size?: Size | undefined;
  /** Whether the text stands at the start or in the middle. Default `"start"`. */
  align?: Align | undefined;
  /** The words, for a page in another language. */
  labels?: Partial<QuestionFlowLabels> | undefined;
}

export type QuestionFlowProps = QuestionFlowOwnProps &
  Omit<ComponentPropsWithoutRef<"form">, keyof QuestionFlowOwnProps>;

/** Where people are in a flow, and what moves them. */
export interface UseQuestionFlowReturn {
  /** The question that shows. Empty in the first render on a server. */
  step: string;
  /** The questions of this path by name, those that are likely to come included. */
  path: readonly string[];
  /** The place of the question in the path, from 1. */
  number: number;
  count: number;
  /** False while the answers can still change the count. */
  isExact: boolean;
  /** How far people have come, from 0 to 1. It never goes back. */
  progress: number;
  isFirst: boolean;
  isLast: boolean;
  status: "question" | "sending" | "done";
  /** What is wrong with the question that shows. */
  error: string | undefined;
  answers: FlowAnswers;
  /** Links a control of your own, or one that isn't right inside its FlowQuestion. */
  setAnswer: (name: string, answer: FlowAnswer | undefined) => void;
  /** Checks the question and goes to the next one, or finishes. */
  goNext: () => void;
  goBack: () => void;
}

/** What a question tells its flow. */
interface Question {
  element: HTMLElement | null;
  when: FlowQuestionOwnProps["when"];
  next: FlowQuestionOwnProps["next"];
  required: boolean;
  validate: FlowQuestionOwnProps["validate"];
  /** What its control says that it begins with. */
  initial: FlowAnswer | undefined;
}

interface Flow extends UseQuestionFlowReturn {
  labels: QuestionFlowLabels;
  size: Size;
  align: Align;
  letters: boolean;
  animation: "slide" | "fade" | "none";
  /** Which way people went last. Null before they have gone anywhere, when nothing should move. */
  moved: "on" | "back" | null;
  register: (name: string, question: Question) => () => void;
  /** Whether this is the question to show while nobody knows yet which there are. */
  claim: (name: string, when: FlowQuestionOwnProps["when"]) => boolean;
  chosen: (radio: Element) => void;
  settle: () => void;
}

const FlowContext = createContext<Flow | null>(null);

function useFlow(part: string): Flow {
  const flow = useContext(FlowContext);
  if (!flow) throw new Error(`Glowyx UI: ${part} has to be inside a QuestionFlow.`);
  return flow;
}

/** For a part of your own inside a QuestionFlow: where people are, their answers and the way on. */
export function useQuestionFlow(): UseQuestionFlowReturn {
  return useFlow("useQuestionFlow");
}

/** So that people see what they chose, in milliseconds. */
const PAUSE = 300;
/** Where the history keeps the question. */
const KEY = "glowyxQuestion";

const isEmpty = (answer: FlowAnswer | undefined) =>
  answer === undefined ||
  answer === null ||
  answer === false ||
  (typeof answer === "string" && !answer.trim()) ||
  (Array.isArray(answer) && answer.length === 0);

const same = (a: unknown, b: unknown) => JSON.stringify(a ?? null) === JSON.stringify(b ?? null);

interface Plan {
  /** Every question, in the order of the page. */
  names: readonly string[];
  path: readonly string[];
  /** The questions that decide what comes next, and those that may not come at all. */
  forks: readonly string[];
  maybe: readonly string[];
}

/** The way through the questions with these answers. Those that are still to come go by the page's order. */
function planOf(
  questions: ReadonlyMap<string, Question>,
  given: FlowAnswers,
  passed: ReadonlySet<string>,
): Plan {
  const all = [...questions].sort(([, a], [, b]) =>
    a.element && b.element
      ? a.element.compareDocumentPosition(b.element) & Node.DOCUMENT_POSITION_FOLLOWING
        ? -1
        : 1
      : 0,
  );
  const names = all.map(([name]) => name);
  const answers = withInitial(questions, given);
  const path: string[] = [];
  let at = 0;
  while (at < all.length) {
    const [name, { when, next }] = all[at] as [string, Question];
    if (when && !when(answers)) {
      at++;
      continue;
    }
    if (path.includes(name)) break;
    path.push(name);
    // Nobody knows where a question leads that hasn't been answered yet.
    const to =
      next && (answers[name] !== undefined || passed.has(name))
        ? next(answers[name], answers)
        : undefined;
    if (to === "end") break;
    const found = to === undefined ? -1 : names.indexOf(to);
    at = found < 0 ? at + 1 : found;
  }
  const having = (prop: "next" | "when") => names.filter((name) => questions.get(name)?.[prop]);
  return { names, path, forks: having("next"), maybe: having("when") };
}

function withInitial(questions: ReadonlyMap<string, Question>, answers: FlowAnswers): FlowAnswers {
  const all = { ...answers };
  for (const [name, { initial }] of questions) all[name] ??= initial;
  return all;
}

/**
 * Asks one question at a time, and lets the answers decide which comes next. It is one form:
 * FlowQuestion holds a question with any control, FlowProgress and FlowActions go before and after them.
 */
export const QuestionFlow = forwardRef<HTMLFormElement, QuestionFlowProps>(function QuestionFlow(
  {
    answers: answersProp,
    defaultAnswers = {},
    onAnswersChange,
    step: stepProp,
    defaultStep = "",
    onStepChange,
    onComplete,
    done,
    autoAdvance = true,
    letters = true,
    history: usesHistory = false,
    animation = "slide",
    size = "md",
    align = "start",
    labels: ownLabels,
    className,
    children,
    onSubmit,
    ...props
  },
  ref,
) {
  const labels = { ...englishLabels, ...ownLabels };
  const hydrated = useHydrated();
  const { announce, region } = useAnnounce({ delay: 100, politeness: "assertive" });
  const [answers, setAnswers] = useControllableState<FlowAnswers>({
    value: answersProp,
    defaultValue: defaultAnswers,
    onValueChange: onAnswersChange,
    name: "answers",
  });
  const [asked, setStep] = useControllableState({
    value: stepProp,
    defaultValue: defaultStep,
    onValueChange: onStepChange,
    name: "step",
  });

  const questions = useRef(new Map<string, Question>());
  /** The questions people have gone on from. */
  const passed = useRef(new Set<string>());
  /** The step that people came to by themselves, or that the last render showed. */
  const reached = useRef("");
  const latest = useRef(answers);
  const [, lookAgain] = useReducer((count: number) => count + 1, 0);
  const [known, setPlan] = useState<Plan>({ names: [], path: [], forks: [], maybe: [] });
  const { names, path } = known;
  const [status, setStatus] = useState<UseQuestionFlowReturn["status"]>("question");
  const [problem, setProblem] = useState<{ step: string; message: string } | null>(null);
  const [moved, setMoved] = useState<Flow["moved"]>(null);

  // A step that the answers have taken off the path gives way to the last one before it.
  const before = names.slice(0, names.indexOf(asked) + 1);
  const step = path.includes(asked)
    ? asked
    : path.length
      ? (path.filter((name) => before.includes(name)).pop() ?? (path[0] as string))
      : asked;
  const at = path.indexOf(step);
  const count = path.length;
  const [furthest, setFurthest] = useState(0);
  const progress = status === "done" ? 1 : Math.max(furthest, count ? Math.max(at, 0) / count : 0);
  if (progress > furthest) setFurthest(progress);

  // After every render, as `when` and `next` may look at something outside. The questions have told
  // by then what they are.
  useIsomorphicLayoutEffect(() => {
    latest.current = answers;
    // An owner who has taken back the answers and the step: this is another walk.
    if (
      at <= 0 &&
      step !== reached.current &&
      Object.values(answers).every((a) => a === undefined)
    ) {
      passed.current.clear();
      setFurthest(0);
    }
    reached.current = step;
    const plan = planOf(questions.current, answers, passed.current);
    if (!same(plan, known)) setPlan(plan);
  });

  /** What takes the focus once it is on the page. */
  const wanted = useRef<{ step: string; what: "question" | "error" } | "done" | null>(null);
  const end = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const want = wanted.current;
    if (want === "done") {
      wanted.current = null;
      end.current?.focus();
    } else if (want?.step === step) {
      const element = questions.current.get(step)?.element;
      if (!element) return;
      wanted.current = null;
      const control = want.what === "error" && tabbableIn(element)[0];
      const root = element.getRootNode() as Document | ShadowRoot;
      // What has the focus isn't read again by itself.
      if (control && element.contains(root.activeElement) && element !== root.activeElement) {
        announce(problem?.message ?? "");
      } else (control || element).focus();
    }
  });

  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  const move = (to: string, way: "on" | "back") => {
    clearTimeout(timer.current);
    reached.current = to;
    wanted.current = { step: to, what: "question" };
    setProblem(null);
    setStatus("question");
    setMoved(way);
    setStep(to);
  };

  /** Where the history had no question of ours yet. */
  const began = useRef<string | null>(null);
  const onHistory = useStableCallback(({ state }: PopStateEvent) => {
    const to = state?.[KEY] ?? began.current;
    const place = path.indexOf(to);
    if (place >= 0 && (to !== step || status === "done")) move(to, place < at ? "back" : "on");
  });
  useEffect(() => {
    if (!usesHistory) return;
    window.addEventListener("popstate", onHistory);
    return () => window.removeEventListener("popstate", onHistory);
  }, [usesHistory, onHistory]);

  const problemOf = (now: FlowAnswers): string => {
    const question = questions.current.get(step);
    if (question?.required && isEmpty(now[step])) return labels.required;
    // An address without an @, for example.
    for (const input of question?.element?.querySelectorAll("input,textarea") ?? []) {
      const { validity, validationMessage } = input as HTMLInputElement;
      if (!validity.valid) return validationMessage;
    }
    return question?.validate?.(now[step], now) ?? "";
  };

  const finish = async (now: FlowAnswers, on: readonly string[]) => {
    const failed = (error: unknown) => {
      const message = labels.failed(error);
      setStatus("question");
      setProblem({ step, message });
      announce(message);
    };
    const through = () => {
      setStatus(done === undefined ? "question" : "done");
      if (done !== undefined) wanted.current = "done";
    };
    const given = on.filter((name) => now[name] !== undefined).map((name) => [name, now[name]]);
    try {
      const running = onComplete?.(Object.fromEntries(given));
      if (running instanceof Promise) {
        setStatus("sending");
        await running;
      }
      through();
    } catch (error) {
      failed(error);
    }
  };

  /** `byItself`: after a choice, which never finishes the flow. */
  const goOn = useStableCallback((byItself: boolean) => {
    clearTimeout(timer.current);
    if (status !== "question" || !step) return;
    const now = withInitial(questions.current, latest.current);
    const message = problemOf(now);
    if (message) {
      wanted.current = { step, what: "error" };
      setProblem({ step, message });
      // For the effect above, when the same message is there already.
      lookAgain();
      return;
    }
    const plan = planOf(questions.current, latest.current, new Set(passed.current).add(step));
    const to = plan.path[plan.path.indexOf(step) + 1];
    if (to === undefined) {
      if (!byItself) {
        setProblem(null);
        finish(now, plan.path);
      }
      return;
    }
    passed.current.add(step);
    if (usesHistory) {
      if (window.history.state?.[KEY] === undefined) began.current = step;
      // With what the app's router keeps there.
      window.history.pushState({ ...window.history.state, [KEY]: to }, "");
    }
    move(to, "on");
  });
  const goNext = useStableCallback(() => goOn(false));

  const goBack = useStableCallback(() => {
    const to = path[at - 1];
    if (to === undefined || status === "sending") return;
    // An entry of ours: the one before it is the question before.
    if (usesHistory && began.current !== null && window.history.state?.[KEY] === step) {
      window.history.back();
    } else move(to, "back");
  });

  const setAnswer = useStableCallback((name: string, answer: FlowAnswer | undefined) => {
    latest.current = { ...latest.current, [name]: answer };
    if (problem?.step === name) setProblem(null);
    setAnswers(latest.current);
  });

  const register = useStableCallback((name: string, question: Question) => {
    const isNew = !questions.current.has(name);
    questions.current.set(name, question);
    if (isNew) lookAgain();
    return () => {
      if (questions.current.get(name) !== question) return;
      questions.current.delete(name);
      lookAgain();
    };
  });

  const first = useRef<string | null>(null);

  const flow: Flow = {
    step,
    path,
    number: Math.max(at, 0) + 1,
    count,
    isExact: !names.some((name, i) => {
      const ahead = i - names.indexOf(step);
      return (
        (ahead >= 0 && known.forks.includes(name)) || (ahead > 0 && known.maybe.includes(name))
      );
    }),
    progress,
    isFirst: at <= 0,
    isLast: at >= 0 && at === count - 1,
    status,
    error: problem?.step === step ? problem.message : undefined,
    answers,
    setAnswer,
    goNext,
    goBack,
    labels,
    size,
    align,
    letters,
    animation,
    moved,
    register,
    claim: (name, when) => {
      if (first.current === null && (!when || when(answers))) first.current = name;
      return first.current === name;
    },
    chosen: (radio) => {
      clearTimeout(timer.current);
      if (!autoAdvance) return;
      timer.current = setTimeout(() => {
        // A second press on a star of a Rating takes it back.
        if (radio.matches("[aria-checked=true],:checked")) goOn(true);
      }, PAUSE);
    },
    settle: () => clearTimeout(timer.current),
  };

  return (
    <FlowContext.Provider value={flow}>
      <form
        ref={ref}
        data-slot="question-flow"
        data-status={status}
        // The browser's own check would stop at questions that don't show. Without scripts all do.
        noValidate={hydrated}
        className={cn(
          "relative mx-auto flex w-full max-w-(--glowyx-question-flow-width,--spacing(160)) flex-col",
          size === "md"
            ? "gap-(--glowyx-question-flow-gap,--spacing(6))"
            : "gap-(--glowyx-question-flow-gap,--spacing(8))",
          className,
        )}
        {...props}
        onSubmit={(event) => {
          onSubmit?.(event);
          if (event.defaultPrevented) return;
          const now = withInitial(questions.current, latest.current);
          if (!onComplete && flow.isLast && !problemOf(now)) return;
          event.preventDefault();
          goNext();
        }}
      >
        {children}
        {status === "done" && (
          <div
            ref={end}
            tabIndex={-1}
            data-slot="question-flow-done"
            className={cn("focus:outline-hidden", align === "center" && "text-center")}
          >
            {done}
          </div>
        )}
        {region}
      </form>
    </FlowContext.Provider>
  );
});

export interface FlowQuestionOwnProps {
  /** The name of its answer. */
  name: string;
  /** Whether it takes an answer to go on. Default `false`. */
  required?: boolean | undefined;
  /**
   * The name of the question after this one, or `"end"`. Gets the answer, `undefined` if it was passed
   * over. Default: the next one on the page.
   */
  next?: ((answer: FlowAnswer | undefined, answers: FlowAnswers) => string | undefined) | undefined;
  /** Whether it is asked at all, by the answers so far. Default: always. */
  when?: ((answers: FlowAnswers) => boolean) | undefined;
  /** Says what is wrong with an answer. */
  validate?:
    | ((answer: FlowAnswer | undefined, answers: FlowAnswers) => string | null | undefined)
    | undefined;
  /** A FlowQuestionTitle, a FlowQuestionHint and one control of the library. */
  children?: ReactNode | undefined;
}

export type FlowQuestionProps = FlowQuestionOwnProps &
  Omit<ComponentPropsWithoutRef<"fieldset">, keyof FlowQuestionOwnProps | "disabled">;

interface ControlProps {
  defaultValue?: FlowAnswer | undefined;
  onValueChange?: ((value: FlowAnswer, ...rest: unknown[]) => void) | undefined;
}

const TitleIdContext = createContext<string | undefined>(undefined);

/** A letter in a box like a key, in the place of the radio button or the checkbox. */
const letterClasses = [
  "[counter-reset:glowyx-choice] [&_[data-slot=choice-card]]:[counter-increment:glowyx-choice]",
  "[&_[data-slot=choice-card]]:before:content-[counter(glowyx-choice,upper-alpha)]",
  "[&_[data-slot=choice-card]]:before:col-start-1 [&_[data-slot=choice-card]]:before:row-start-1 [&_[data-slot=choice-card]]:before:me-3",
  "[&_[data-slot=choice-card]]:before:my-[calc((1lh-1.5rem)/2)] [&_[data-slot=choice-card]]:before:flex [&_[data-slot=choice-card]]:before:size-6 [&_[data-slot=choice-card]]:before:items-center [&_[data-slot=choice-card]]:before:justify-center",
  "[&_[data-slot=choice-card]]:before:rounded-[min(calc(var(--radius)*0.6),0.5rem)] [&_[data-slot=choice-card]]:before:border [&_[data-slot=choice-card]]:before:border-input [&_[data-slot=choice-card]]:before:bg-muted",
  "[&_[data-slot=choice-card]]:before:font-medium [&_[data-slot=choice-card]]:before:text-foreground [&_[data-slot=choice-card]]:before:text-xs",
  "[&_[data-slot=choice-card]:has(>[data-checked])]:before:border-primary [&_[data-slot=choice-card]:has(>[data-checked])]:before:bg-primary [&_[data-slot=choice-card]:has(>[data-checked])]:before:text-primary-foreground",
  "forced-colors:[&_[data-slot=choice-card]:has(>[data-checked])]:before:bg-[Highlight] forced-colors:[&_[data-slot=choice-card]:has(>[data-checked])]:before:text-[HighlightText]",
  "[&_[data-slot=choice-card]]:before:forced-color-adjust-none forced-colors:[&_[data-slot=choice-card]]:before:border-[CanvasText] forced-colors:[&_[data-slot=choice-card]]:before:bg-[Canvas] forced-colors:[&_[data-slot=choice-card]]:before:text-[CanvasText]",
  // Still there for the keys and for screen readers.
  "[&_[data-slot=choice-card-control]]:opacity-0",
].join(" ");

/** Coming from below on the way on, and from above on the way back. */
const motionClasses = {
  slide: {
    on: "motion-safe:starting:translate-x-0 motion-safe:starting:translate-y-4",
    back: "motion-safe:starting:translate-x-0 motion-safe:starting:-translate-y-4",
  },
  fade: { on: "", back: "" },
};

const typesText = "input:not([type=radio],[type=checkbox],[type=button],[type=submit]),textarea";

/** The control of a question: the first component in it that isn't one of ours. */
const isControl = (child: ReactNode): child is ReactElement<ControlProps> =>
  isValidElement(child) &&
  typeof child.type !== "string" &&
  typeOf(child) !== FlowQuestionTitle &&
  typeOf(child) !== FlowQuestionHint;

/**
 * One question. The first component in it after the title and the hint is its control: it gets the
 * answer as `defaultValue`, and what its `onValueChange` says is the answer from then on.
 */
export const FlowQuestion = forwardRef<HTMLFieldSetElement, FlowQuestionProps>(
  function FlowQuestion(
    { name, required = false, next, when, validate, className, children, ...props },
    forwardedRef,
  ) {
    const flow = useFlow("FlowQuestion");
    const { step, path, status, animation, moved, register } = flow;
    const id = useId();
    const element = useRef<HTMLFieldSetElement>(null);
    const ref = useMergedRefs(element, forwardedRef);
    const answer = flow.answers[name];

    // An answer that doesn't come from the control itself starts it again with that answer.
    const [said, setSaid] = useState(answer);
    const [version, startAgain] = useReducer((times: number) => times + 1, 0);
    if (!same(said, answer)) {
      setSaid(answer);
      startAgain();
    }

    const all = Children.toArray(children);
    const place = all.findIndex(isControl);
    const control = all[place] as ReactElement<ControlProps> | undefined;
    if (control) {
      const { defaultValue, onValueChange } = control.props;
      all[place] = cloneElement(control, {
        key: `${control.key}-${version}`,
        defaultValue: answer === undefined ? defaultValue : answer,
        onValueChange: (value: FlowAnswer, ...rest: unknown[]) => {
          onValueChange?.(value, ...rest);
          setSaid(value);
          flow.setAnswer(name, value);
        },
      });
    }
    const initial = control?.props.defaultValue;

    useIsomorphicLayoutEffect(
      () => register(name, { element: element.current, when, next, required, validate, initial }),
      [name, when, next, required, validate, initial, register],
    );

    const isCurrent = status !== "done" && (step ? step === name : flow.claim(name, when));
    /** Whether a press or a letter chose, and not the arrow keys, which go through all the choices. */
    const isPress = useRef(false);

    const handleKey = (event: KeyboardEvent<HTMLFieldSetElement>) => {
      const target = event.target as HTMLElement;
      const root = event.currentTarget;
      if (event.nativeEvent.isComposing || event.metaKey || event.altKey) return;
      const typesHere = target.matches(typesText) || target.isContentEditable;
      if (event.key === "Enter") {
        // Base UI keeps Enter from these two, as it does nothing there.
        const isChoice = target.matches("[role=radio],[role=checkbox]");
        const isLine = target.matches(typesText) && target.localName === "input";
        const goes = isChoice || target === root || (isLine && !event.defaultPrevented);
        if (goes || (event.ctrlKey && typesHere)) {
          event.preventDefault();
          flow.goNext();
        }
        return;
      }
      if (event.ctrlKey || event.defaultPrevented || event.key.length > 1 || typesHere) return;
      const cards = root.querySelectorAll("[data-slot=choice-card]");
      if (cards.length) {
        // By the place of the key where the keyboard writes other letters.
        const letter = /^[a-z]$/i.test(event.key) ? event.key : event.code.replace(/^Key/, "");
        const card =
          flow.letters && letter.length === 1 ? cards[Number.parseInt(letter, 36) - 10] : undefined;
        const choice = card?.querySelector<HTMLElement>(
          "[data-slot=choice-card-control]:not([data-disabled])",
        );
        if (!choice) return;
        event.preventDefault();
        choice.focus();
        isPress.current = true;
        choice.click();
      } else if (target === root) {
        // Whoever begins to write means the field.
        root.querySelector<HTMLElement>(typesText)?.focus();
      }
    };

    return (
      <TitleIdContext.Provider value={`${id}-title`}>
        <Field
          ref={ref as never}
          name={name}
          invalid={isCurrent && flow.error !== undefined}
          // Off the path or not, only what is on it is sent when the browser sends the form.
          render={
            <fieldset
              disabled={path.length > 0 && !path.includes(name)}
              aria-labelledby={`${id}-title`}
            />
          }
          {...(props as object)}
          data-slot="flow-question"
          data-current={isCurrent ? "" : undefined}
          tabIndex={-1}
          aria-describedby={`${id}-place`}
          className={cn(
            "m-0 min-w-0 gap-0 border-0 p-0 focus:outline-hidden",
            !isCurrent && "hidden noscript:flex",
            flow.align === "center" && "items-stretch",
            flow.letters && letterClasses,
            moved &&
              animation !== "none" && [
                "transition-[opacity,translate] duration-200 ease-out starting:opacity-0",
                motionClasses[animation][moved],
              ],
            className,
          )}
          onKeyDownCapture={() => {
            isPress.current = false;
            flow.settle();
          }}
          onPointerDownCapture={() => {
            isPress.current = true;
          }}
          onKeyDown={(event) => {
            props.onKeyDown?.(event as never);
            handleKey(event as unknown as KeyboardEvent<HTMLFieldSetElement>);
          }}
          onClick={(event) => {
            props.onClick?.(event as never);
            const radio = (event.target as Element).closest("[role=radio]");
            if (isPress.current && radio) flow.chosen(radio);
          }}
        >
          <span id={`${id}-place`} className="glowyx sr-only">
            {isCurrent && flow.count > 0 ? flow.labels.place(flow) : ""}
          </span>
          {all}
          <FieldError
            data-slot="flow-question-error"
            className={cn("mt-3", flow.align === "center" && "text-center")}
          >
            {flow.error}
          </FieldError>
        </Field>
      </TitleIdContext.Provider>
    );
  },
);

export type FlowQuestionTitleProps = Omit<BaseField.Label.Props, "id" | "nativeLabel">;

/** The question. It names the control, and is an `h2` unless `render` says otherwise. */
export const FlowQuestionTitle = forwardRef<HTMLElement, FlowQuestionTitleProps>(
  function FlowQuestionTitle({ className, render, ...props }, ref) {
    const { size, align } = useFlow("FlowQuestionTitle");
    return (
      // biome-ignore lint/a11y/noLabelWithoutControl: Base UI's Field.Label finds its control through the enclosing Field
      <BaseField.Label
        ref={ref as never}
        id={useContext(TitleIdContext)}
        nativeLabel={false}
        // biome-ignore lint/a11y/useHeadingContent: Base UI puts the question in it
        render={render ?? <h2 />}
        data-slot="flow-question-title"
        className={mergeClassName(
          cn(
            "m-0 text-balance font-semibold text-foreground leading-tight tracking-tight wrap-break-word",
            size === "md" ? "mb-5 text-xl sm:text-2xl" : "mb-6 text-2xl sm:text-3xl",
            "has-[+[data-slot=flow-question-hint]]:mb-2",
            align === "center" && "text-center",
          ),
          className,
        )}
        {...props}
      />
    );
  },
);

export type FlowQuestionHintProps = FieldDescriptionProps;

/** A line below the question that helps to answer it. It describes the control. */
export const FlowQuestionHint = forwardRef<HTMLParagraphElement, FlowQuestionHintProps>(
  function FlowQuestionHint({ className, ...props }, ref) {
    const { size, align } = useFlow("FlowQuestionHint");
    return (
      <FieldDescription
        ref={ref}
        className={mergeClassName(
          cn(
            "m-0 mb-5 text-pretty",
            size === "md" ? "text-sm" : "mb-6 text-base",
            align === "center" && "text-center",
          ),
          className,
        )}
        {...props}
        data-slot="flow-question-hint"
      />
    );
  },
);

export type FlowActionsProps = PartProps<"div">;

/** Back, and Next or the last button. Anything inside it stands between the two. */
export const FlowActions = forwardRef<HTMLDivElement, FlowActionsProps>(function FlowActions(
  { children, ...props },
  ref,
) {
  const { labels, size, align, isFirst, isLast, status, goBack } = useFlow("FlowActions");
  const buttonSize = size === "lg" ? "lg" : undefined;
  const row = usePart(
    "div",
    "flow-actions",
    cn(
      "flex flex-wrap items-center gap-3",
      align === "center" ? "justify-center" : "justify-between",
    ),
    {
      ...props,
      children: (
        <>
          {!isFirst && (
            <Button
              variant="ghost"
              size={buttonSize}
              disabled={status === "sending"}
              onClick={goBack}
              className={align === "center" ? undefined : "-ms-3"}
            >
              {labels.back}
            </Button>
          )}
          {children}
          <Button
            type="submit"
            size={buttonSize}
            loading={status === "sending"}
            className={align === "center" ? "min-w-28" : "ms-auto min-w-28"}
            // The second press of a double click would skip the next question.
            onClick={(event) => {
              if (event.detail > 1) event.preventDefault();
            }}
          >
            {isLast ? labels.finish : labels.next}
          </Button>
        </>
      ),
    },
    ref as ForwardedRef<HTMLElement>,
  );
  return status === "done" ? null : row;
});

export interface FlowProgressOwnProps {
  /** A thin line, or the place in words. Default `"line"`. */
  variant?: "line" | "numbers" | undefined;
}

export type FlowProgressProps = FlowProgressOwnProps & Omit<PartProps<"div">, "children">;

/** How far people have come on their path. It never goes backwards. */
export const FlowProgress = forwardRef<HTMLDivElement, FlowProgressProps>(function FlowProgress(
  { variant = "line", ...props },
  ref,
) {
  const flow = useFlow("FlowProgress");
  const { labels, align, progress, count, status } = flow;
  const place = count > 0 && status !== "done" ? labels.place(flow) : "";
  return usePart(
    "div",
    "flow-progress",
    variant === "line"
      ? "w-full"
      : cn(
          "min-h-5 text-muted-foreground text-sm tabular-nums",
          align === "center" && "text-center",
        ),
    {
      ...props,
      children:
        variant === "line" ? (
          <Progress
            aria-label={labels.progress}
            aria-valuetext={place || undefined}
            value={Math.round(progress * 100)}
            className="[&_[data-slot=progress-track]]:h-[3px]"
          />
        ) : (
          place
        ),
    },
    ref as ForwardedRef<HTMLElement>,
  );
});
