"use client";

import { Field as BaseField } from "@base-ui/react/field";
import type { Form as BaseForm } from "@base-ui/react/form";
import { mergeProps } from "@base-ui/react/merge-props";
import { cn } from "cn";
import {
  type ComponentPropsWithoutRef,
  createContext,
  type ForwardedRef,
  forwardRef,
  type ReactNode,
  type RefObject,
  useContext,
  useEffect,
  useId,
  useReducer,
  useRef,
  useState,
} from "react";
import { flushSync } from "react-dom";
import { useControllableState } from "../../hooks/use-controllable-state.js";
import { useIsomorphicLayoutEffect } from "../../hooks/use-isomorphic-layout-effect.js";
import { useMergedRefs } from "../../hooks/use-merged-refs.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { useStableCallback } from "../../hooks/use-stable-callback.js";
import { type UseStepsReturn, useSteps } from "../../hooks/use-steps.js";
import { mergeClassName } from "../../lib/merge-class-name.js";
import { Button, type ButtonProps } from "./button.js";
import { DescriptionList } from "./description-list.js";
import { Form, type FormProps } from "./form.js";
import {
  Stepper,
  StepperIndicator,
  StepperItem,
  StepperList,
  type StepperProps,
  StepperTitle,
  StepperTrigger,
} from "./stepper.js";

/** What people put into one step, by the names of its fields, as Form's `onFormSubmit` has it. */
export type WizardStepValues = Readonly<BaseForm.Values>;

/** The answers by step. A step that nobody has left yet isn't there. */
export type WizardValues = Readonly<Record<string, WizardStepValues | undefined>>;

/** What is wrong with the fields of a step, by their names. `undefined` says that a field is right. */
export type WizardErrors = Readonly<Record<string, string | string[] | undefined>>;

/** One step, as data: the progress, the headings and the way through are made of it. */
export interface WizardStepEntry {
  /** Its name, by which the answers go. */
  value: string;
  title: string;
  /**
   * Leaves the step out while it says `true`: out of the count, of the progress and of the answers. It gets
   * the answers of the steps before it, also while people change them.
   */
  skip?: ((values: WizardValues) => boolean) | undefined;
}

export interface WizardLabels {
  back: string;
  next: string;
  /** The button of the last step. */
  finish: string;
  /** Names the progress. */
  progress: string;
  /** Said before the title of a step. */
  position: (step: number, count: number) => string;
  /** The button beside a step in the summary. The step's title is said after it. */
  change: string;
  /** What the summary shows for a box that is ticked, and for one that isn't. */
  yes: string;
  no: string;
  /** The message when `validate` or `onComplete` fails. */
  failed: string;
}

const englishLabels: WizardLabels = {
  back: "Back",
  next: "Next",
  finish: "Finish",
  progress: "Progress",
  position: (step, count) => `Step ${step} of ${count}`,
  change: "Change",
  yes: "Yes",
  no: "No",
  failed: "That didn't work. Check your connection and try again. What you entered is still here.",
};

/** One sentence for the whole, or what is wrong by name. Nothing in return means that all is right. */
type Outcome<Errors> = string | Errors | null | undefined;
type Answer<Errors> =
  // biome-ignore lint/suspicious/noConfusingVoidType: a function that returns nothing finds nothing wrong
  Outcome<Errors> | void | Promise<Outcome<Errors> | void>;

export interface WizardStepDetails {
  /** The answers of all steps that people have left so far, for a draft. */
  values: WizardValues;
}

export interface WizardOwnProps {
  /** The steps in their order. */
  steps: readonly WizardStepEntry[];
  /** The current step, when you hold it yourself. */
  step?: string | undefined;
  /** The step to begin with. Those before it count as done. Default: the first. */
  defaultStep?: string | undefined;
  /** Runs with the step people go to, and with all answers so far. */
  onStepChange?: ((step: string, details: WizardStepDetails) => void) | undefined;
  /** The answers of an earlier visit, by step. Give the fields theirs with `defaultValue`. */
  defaultValues?: WizardValues | undefined;
  /**
   * Gets the answers of all steps that count, by step, once the last one is right. Give back what is wrong,
   * by step and field, or one sentence for the whole. While its promise runs, the button is busy.
   */
  onComplete?:
    | ((values: WizardValues) => Answer<Record<string, WizardErrors | undefined>>)
    | undefined;
  /** Stands in the place of the steps once `onComplete` is through. Without it the last step stays. */
  done?: ReactNode | undefined;
  /**
   * Gets what `validate` or `onComplete` threw. The step stays, with a message at the buttons. Without this
   * handler the error goes to the console.
   */
  onError?: ((error: unknown) => void) | undefined;
  /** Whether each step has to be right before the next one opens. Default `true`. */
  linear?: boolean | undefined;
  /** Where the progress stands: above, or at the side where there is room. Default `"top"`. */
  layout?: "top" | "side" | undefined;
  /** Makes the browser's Back go one step back instead of out of the page. Default `false`. */
  history?: boolean | undefined;
  /** The words, for a page in another language. */
  labels?: Partial<WizardLabels> | undefined;
}

export type WizardProps = WizardOwnProps & Omit<PartProps<"div">, keyof WizardOwnProps>;

/** Where people are in a Wizard, and what moves them. */
export interface UseWizardReturn extends UseStepsReturn {
  /** Checks this step and goes to the next one, or finishes. */
  next: () => void;
  /** Goes one step back, without a check. */
  previous: () => void;
  /** The answers by step, as they were when people left it. */
  values: WizardValues;
  /** Whether a check or `onComplete` is under way. */
  pending: boolean;
  /** What `validate` or `onComplete` said about the fields of this step. */
  errors: WizardErrors;
  /** What is wrong with the whole. */
  message: string | null;
}

/** What a step lends its Wizard. */
interface StepHandle {
  form: RefObject<HTMLFormElement | null>;
  read: () => WizardStepValues;
}

interface Context extends UseWizardReturn {
  entries: readonly WizardStepEntry[];
  /** The steps that count. */
  path: readonly WizardStepEntry[];
  completed: readonly string[];
  wrong: Readonly<Record<string, WizardErrors | undefined>>;
  busy: "check" | "complete" | null;
  linear: boolean;
  layout: "top" | "side";
  labels: WizardLabels;
  /** Which way people went last. Null before they have gone anywhere, when nothing should move. */
  way: "on" | "back" | null;
  formId: (step: string | undefined) => string;
  register: (step: string, handle: StepHandle) => () => void;
  /** Asks the page what it thinks of a step whose Fields are right. */
  check: (validate: WizardStepOwnProps["validate"]) => void;
  /** Takes back what was said of the answers before these. */
  forget: () => void;
  /** Sees whether the answers have changed which steps count. */
  look: () => void;
  /** Goes to a step to change it, and comes back here from there. */
  change: (step: string) => void;
}

const WizardContext = createContext<Context | null>(null);

function useParent(part: string): Context {
  const wizard = useContext(WizardContext);
  if (!wizard) throw new Error(`Glowyx UI: ${part} has to be inside a Wizard.`);
  return wizard;
}

/** For a part of your own inside a Wizard: where people are, their answers and the way on. */
export function useWizard(): UseWizardReturn {
  return useParent("useWizard");
}

/**
 * Where the history keeps the step: by the id of the Wizard, as a page may have two. `from` has the id and the
 * step that an entry was made from.
 */
const KEY = "glowyxWizard";

/** The steps that count with these answers. Each is asked with the answers of those before it. */
function pathOf(steps: readonly WizardStepEntry[], answers: WizardValues) {
  const before: Record<string, WizardStepValues | undefined> = {};
  return steps.filter(({ value, skip }) => {
    if (skip?.(before)) return false;
    before[value] = answers[value];
    return true;
  });
}
const namesOf = (path: readonly WizardStepEntry[]) => path.map(({ value }) => value);

/** Whether two answers are one. An object, such as a date or a file, is the same as long as it is itself. */
const same = (a: unknown, b: unknown): boolean =>
  Object.is(a, b) ||
  (Array.isArray(a) &&
    Array.isArray(b) &&
    a.length === b.length &&
    a.every((each, i) => same(each, b[i])));

const sameValues = (a: WizardStepValues = {}, b: WizardStepValues = {}) =>
  Object.keys({ ...a, ...b }).every((name) => same(a[name], b[name]));

const isPromise = (answer: unknown): answer is Promise<unknown> =>
  typeof (answer as PromiseLike<unknown> | null | undefined)?.then === "function";

/** What is really wrong. A field that is right may stand among them too, without a word. */
const problemsIn = (errors: WizardErrors | null | undefined): WizardErrors =>
  Object.fromEntries(Object.entries(errors ?? {}).filter(([, problem]) => problem?.length));
const isEmpty = (record: object) => Object.keys(record).length === 0;

const none: WizardValues = {};

/**
 * Leads through a long form one step at a time. Each WizardStep is a form of its own, so only what people
 * see is checked. Its answers stay when they go back, and all of them go to `onComplete` together.
 */
export const Wizard = forwardRef<HTMLElement, WizardProps>(function Wizard(
  {
    steps: entries,
    step: stepProp,
    defaultStep,
    onStepChange,
    defaultValues = none,
    onComplete,
    done,
    onError,
    linear = true,
    layout = "top",
    history: usesHistory = false,
    labels: ownLabels,
    children,
    ...props
  },
  ref,
) {
  const id = useId();
  const labels = { ...englishLabels, ...ownLabels };
  const [answers, setAnswers] = useState(defaultValues);
  const path = pathOf(entries, answers);
  const names = namesOf(path);
  const [asked, setStep] = useControllableState<string, [WizardStepDetails]>({
    value: stepProp,
    defaultValue: defaultStep ?? names[0] ?? "",
    onValueChange: onStepChange,
    name: "step",
  });

  /** The answers of each step as they were found right. With others the step isn't done any more. */
  const [right, setRight] = useState<WizardValues>(() =>
    Object.fromEntries(
      names.slice(0, Math.max(0, names.indexOf(asked))).map((name) => [name, answers[name] ?? {}]),
    ),
  );
  const isDone = (name: string, found = right, now = answers) =>
    found[name] !== undefined && sameValues(found[name], now[name]);
  const completed = names.filter((name) => isDone(name));

  const steps = useSteps<string>({
    steps: names,
    value: asked || undefined,
    onValueChange: (to) => setStep(to, { values: answers }),
    completed,
    linear,
  });
  const { value: step, index } = steps;

  const [trace, setTrace] = useState({ step, index, way: null as Context["way"] });
  if (trace.step !== step) setTrace({ step, index, way: index < trace.index ? "back" : "on" });

  const [busy, setBusy] = useState<Context["busy"]>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [wrong, setWrong] = useState<Context["wrong"]>({});

  const forms = useRef(new Map<string, StepHandle>());
  const register = useStableCallback((name: string, handle: StepHandle) => {
    forms.current.set(name, handle);
    return () => {
      if (forms.current.get(name) === handle) forms.current.delete(name);
    };
  });
  const formOf = (name = step) => forms.current.get(name ?? "")?.form.current;
  /** What stands in the fields of the current step now. */
  const gather = (): WizardStepValues =>
    formOf() ? (forms.current.get(step ?? "")?.read() ?? {}) : (answers[step ?? ""] ?? {});

  /** The check or the sending under way. In a ref, since two presses can come before React renders. */
  const running = useRef<AbortController | null>(null);
  const cancel = () => {
    running.current?.abort();
    running.current = null;
    setBusy(null);
  };
  useEffect(() => {
    // A page that was only hidden, as React's Activity does, comes back with its state.
    // eslint-disable-next-line -- nothing is under way any more by then
    setBusy(null);
    return () => {
      running.current?.abort();
      running.current = null;
    };
  }, []);

  const fail = useStableCallback((error: unknown) => {
    setMessage(labels.failed);
    if (onError) onError(error);
    else console.error(error);
  });

  /** Waits for what a function of the page says. After `cancel` its answer counts for nothing. */
  const ask = <Errors,>(
    what: "check" | "complete",
    call: (signal: AbortSignal) => Answer<Errors>,
    then: (outcome: Outcome<Errors>) => void,
  ) => {
    const controller = new AbortController();
    setMessage(null);
    let answer: Answer<Errors>;
    try {
      answer = call(controller.signal);
    } catch (error) {
      fail(error);
      return;
    }
    if (!isPromise(answer)) {
      then(answer as Outcome<Errors>);
      return;
    }
    running.current = controller;
    setBusy(what);
    const end = (run: () => void) => {
      if (running.current !== controller) return;
      running.current = null;
      setBusy(null);
      run();
    };
    answer.then(
      (outcome) => end(() => then(outcome as Outcome<Errors>)),
      (error) => end(() => fail(error)),
    );
  };

  /** Puts to the fields what is wrong with them, and below the step what no field has a place for. */
  const blame = (errors: Context["wrong"]) => {
    const strays = Object.entries(errors).flatMap(([name, problems = {}]) => {
      const form = formOf(name);
      const isLost = (field: string) =>
        !names.includes(name) || (form && !form.elements.namedItem(field));
      return Object.keys(problems).flatMap((field) =>
        isLost(field) ? (problems[field] ?? []) : [],
      );
    });
    setWrong((last) => ({ ...last, ...errors }));
    setRight((last) => {
      const wrongOnes = Object.keys(errors).map((name) => [name, undefined]);
      return { ...last, ...Object.fromEntries(wrongOnes) };
    });
    setMessage(strays.join(" ") || null);
  };

  /** Where people want to go, while the step they leave is being checked. */
  const target = useRef<string | undefined>(undefined);
  /** Where they looked over their answers when they went back to change one. */
  const origin = useRef<string | undefined>(undefined);
  /** The next step opens at a field, and not at its title. */
  const seeksError = useRef(false);

  const go = (to: string, values: WizardValues, isFromHistory = false) => {
    if (to === origin.current) origin.current = undefined;
    if (usesHistory && !isFromHistory) {
      // With what the app's router keeps there. The first entry has no step of ours yet, or one from before
      // the page was loaded again.
      const { state } = window.history;
      const all = { ...state?.[KEY], from: undefined };
      if (all[id] !== step)
        window.history.replaceState({ ...state, [KEY]: { ...all, [id]: step } }, "");
      window.history.pushState({ ...state, [KEY]: { ...all, [id]: to, from: id + step } }, "");
    }
    setStep(to, { values });
  };

  /** Goes without a check. The answers are kept as they are, and count as done only as they were. */
  const leave = (to: string, isFromHistory = false) => {
    if (step === undefined || busy === "complete") return;
    cancel();
    setMessage(null);
    const values = { ...answers, [step]: gather() };
    setAnswers(values);
    go(to, values, isFromHistory);
  };

  const submit = (to?: string) => {
    target.current = to;
    formOf()?.requestSubmit();
    target.current = undefined;
  };

  const [isThrough, setIsThrough] = useState(false);
  const end = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (isThrough) end.current?.focus();
  }, [isThrough]);
  const conclude = useStableCallback((outcome: Outcome<Context["wrong"]>) => {
    if (typeof outcome === "string") {
      setMessage(outcome || null);
      return;
    }
    const errors = Object.fromEntries(
      Object.entries(outcome ?? {})
        .map(([name, problems]) => [name, problemsIn(problems)] as const)
        .filter(([, problems]) => !isEmpty(problems)),
    );
    if (isEmpty(errors)) {
      setIsThrough(done !== undefined);
      return;
    }
    blame(errors);
    const first = names.find((name) => name in errors);
    if (first === undefined || first === step) return;
    seeksError.current = true;
    go(first, answers);
  });

  const judge = useStableCallback(
    (outcome: Outcome<WizardErrors>, checked: WizardStepValues, to: string | undefined) => {
      if (step === undefined) return;
      const mine = gather();
      // Somebody typed on meanwhile, so this was about other answers.
      if (!sameValues(mine, checked)) {
        submit(to);
        return;
      }
      const values = { ...answers, [step]: mine };
      setAnswers(values);
      if (outcome && typeof outcome === "string") {
        blame({ [step]: {} });
        setMessage(outcome);
        return;
      }
      const problems = typeof outcome === "object" ? problemsIn(outcome) : {};
      if (!isEmpty(problems)) {
        blame({ [step]: problems });
        return;
      }
      const found = { ...right, [step]: mine };
      setRight(found);
      const onward = namesOf(pathOf(entries, values));
      const isOpen = (name: string) => !isDone(name, found, values);
      const ahead = onward.slice(onward.indexOf(step) + 1);
      const goal = to ?? origin.current;
      const next =
        goal !== undefined && ahead.includes(goal)
          ? ahead.find((name) => name === goal || (linear && isOpen(name)))
          : ahead[0];
      if (next !== undefined) go(next, values);
      // The steps after this one have gone in this moment, and a button that says "Next" sends nothing.
      if (next !== undefined || !steps.isLast) return;
      const open = onward.find(isOpen);
      if (open !== undefined) go(open, values);
      else {
        const all = Object.fromEntries(onward.map((name) => [name, values[name] ?? {}]));
        ask("complete", () => onComplete?.(all), conclude);
      }
    },
  );

  const check = useStableCallback<[WizardStepOwnProps["validate"]], void>((validate) => {
    // The Fields have had their say. What stands outside of one is the browser's to check.
    if (running.current || step === undefined || !formOf()?.reportValidity()) return;
    const mine = gather();
    const to = target.current;
    ask(
      "check",
      (signal) => validate?.(mine, { values: { ...answers, [step]: mine }, signal }),
      (outcome: Outcome<WizardErrors>) => judge(outcome, mine, to),
    );
  });

  // Only a press brings the next verdict, and Base UI lets none through while an old one stands.
  const forget = useStableCallback(() => {
    if (running.current || !wrong[step ?? ""]) return;
    flushSync(() => setWrong((last) => ({ ...last, [step ?? ""]: undefined })));
  });

  const look = useStableCallback(() => {
    if (step === undefined) return;
    const values = { ...answers, [step]: gather() };
    if (!same(namesOf(pathOf(entries, values)), names)) setAnswers(values);
  });

  const next = useStableCallback(() => submit());
  const previous = useStableCallback(() => {
    const to = names[index - 1];
    if (to === undefined || busy === "complete") return;
    origin.current = undefined;
    // The entry before this one is that step, so the browser's own Back leads there too.
    if (usesHistory && window.history.state?.[KEY]?.from === id + to) window.history.back();
    else leave(to);
  });
  const goTo = useStableCallback((to: string) => {
    const at = names.indexOf(to);
    if (at < 0 || at === index) return;
    origin.current = undefined;
    // Where the order is free, nobody is held up on the way. The last step looks whether all are done.
    if (at > index && linear) submit(to);
    else leave(to);
  });
  const change = useStableCallback((to: string) => {
    origin.current = step;
    leave(to);
  });

  const onHistory = useStableCallback(({ state }: PopStateEvent) => {
    const to = state?.[KEY]?.[id];
    const at = names.indexOf(to);
    // After the end nobody is at a step any more, and a draft would come back.
    if (isThrough || at < 0 || at === index || (at > index && !steps.canGoTo(to))) return;
    origin.current = undefined;
    leave(to, true);
  });
  useEffect(() => {
    if (!usesHistory) return;
    window.addEventListener("popstate", onHistory);
    return () => window.removeEventListener("popstate", onHistory);
  }, [usesHistory, onHistory]);

  const [, lookAgain] = useReducer((count: number) => count + 1, 0);
  const shown = useRef(step);
  useEffect(() => {
    if (shown.current === step) return;
    const form = formOf();
    const field = form?.querySelector<HTMLElement>("[aria-invalid=true]");
    if (seeksError.current && !field) {
      // The fields hear of it one render later.
      seeksError.current = false;
      lookAgain();
      return;
    }
    shown.current = step;
    seeksError.current = false;
    if (!form) return;
    const title = form.querySelector<HTMLElement>("[data-slot=wizard-title]");
    const goal = (wrong[step ?? ""] && field) || title || form;
    goal.focus({ preventScroll: true });
    goal.scrollIntoView?.({ block: "nearest" });
  });

  const wizard: Context = {
    ...steps,
    goTo,
    next,
    previous,
    values: answers,
    pending: busy !== null,
    errors: wrong[step ?? ""] ?? {},
    message,
    entries,
    path,
    completed,
    wrong,
    busy,
    linear,
    layout,
    labels,
    way: trace.way,
    formId: (name) => `${id}-${entries.findIndex(({ value }) => value === name)}`,
    register,
    check,
    forget,
    look,
    change,
  };

  return usePart(
    "div",
    "wizard",
    "@container/wizard w-full min-w-0 text-foreground",
    {
      ...props,
      children: (
        <WizardContext.Provider value={wizard}>
          <div
            data-slot="wizard-layout"
            className={cn(
              "flex flex-col gap-(--glowyx-wizard-gap,--spacing(6))",
              // Without a progress there is no side.
              layout === "side" && [
                "@2xl/wizard:has-[>[data-slot=wizard-progress]]:grid @2xl/wizard:grid-cols-[13rem_minmax(0,1fr)] @2xl/wizard:grid-rows-[auto_1fr] @2xl/wizard:gap-x-10",
                "@2xl/wizard:[&>:not([data-slot=wizard-progress])]:col-start-2",
              ],
            )}
          >
            {isThrough ? (
              <div
                ref={end}
                tabIndex={-1}
                data-slot="wizard-done"
                className="min-w-0 focus:outline-hidden"
              >
                {done}
              </div>
            ) : (
              children
            )}
          </div>
        </WizardContext.Provider>
      ),
    },
    ref,
    { "data-layout": layout },
  );
});

export type WizardProgressProps = Omit<
  StepperProps,
  | "steps"
  | "titles"
  | "value"
  | "defaultValue"
  | "onValueChange"
  | "completed"
  | "linear"
  | "readOnly"
  | "disabled"
  | "orientation"
>;

/**
 * Shows the steps, what is done and where people are, in a Stepper. It takes all the looks of one. With a
 * single step there is nothing to show.
 */
export const WizardProgress = forwardRef<HTMLDivElement, WizardProgressProps>(
  function WizardProgress({ className, children, labels: ownLabels, ...props }, ref) {
    const { path, value, goTo, completed, linear, busy, wrong, layout, labels } =
      useParent("WizardProgress");
    if (path.length < 2) return null;
    const stepper: StepperProps = {
      label: labels.progress,
      ...props,
      labels: { position: labels.position, ...ownLabels },
      steps: namesOf(path),
      value,
      onValueChange: goTo,
      completed,
      linear,
      disabled: busy === "complete",
      children: children ?? (
        <StepperList>
          {path.map((step) => (
            <StepperItem
              key={step.value}
              value={step.value}
              status={
                busy === "check" && step.value === value
                  ? "loading"
                  : isEmpty(wrong[step.value] ?? {})
                    ? undefined
                    : "error"
              }
            >
              <StepperTrigger>
                <StepperIndicator />
                <StepperTitle>{step.title}</StepperTitle>
              </StepperTrigger>
            </StepperItem>
          ))}
        </StepperList>
      ),
    };
    return (
      <div
        ref={ref}
        data-slot="wizard-progress"
        className={cn(
          "min-w-0",
          layout === "side" &&
            "@2xl/wizard:sticky @2xl/wizard:top-[calc(var(--glowyx-sticky-top,var(--glowyx-inset-top,0px))+1rem)] @2xl/wizard:row-span-2 @2xl/wizard:self-start",
          className,
        )}
      >
        {layout === "top" ? (
          <Stepper {...stepper} />
        ) : (
          // One for each width, so that the server's page is right at both. Only one is ever there to be read.
          <>
            <Stepper {...stepper} variant="compact" className="@2xl/wizard:hidden" />
            <Stepper {...stepper} orientation="vertical" className="hidden @2xl/wizard:block" />
          </>
        )}
      </div>
    );
  },
);

export interface WizardStepOwnProps {
  /** Which of the `steps` it is. */
  value: string;
  /**
   * Looks at the answers once all Fields are right. Give back what is wrong by field, or one sentence for the
   * whole. While its promise runs, the button is busy, and `signal` is aborted when people go back.
   */
  validate?:
    | ((
        values: WizardStepValues,
        details: { values: WizardValues; signal: AbortSignal },
      ) => Answer<WizardErrors>)
    | undefined;
  /** Keeps the step in the page while people are at another, hidden and with what they typed. Default `true`. */
  keepMounted?: boolean | undefined;
}

export type WizardStepProps = WizardStepOwnProps &
  Omit<
    FormProps,
    keyof WizardStepOwnProps | "id" | "hidden" | "errors" | "onSubmit" | "onFormSubmit"
  >;

const StepContext = createContext<string | undefined>(undefined);

/** From the side one goes to. The property itself, since Safari leaves out a start that stands in variables. */
const shifts = {
  on: "starting:[translate:--spacing(2)] rtl:starting:[translate:--spacing(-2)]",
  back: "starting:[translate:--spacing(-2)] rtl:starting:[translate:--spacing(2)]",
};

/**
 * One step: a Form with a WizardTitle and the fields. It is there from the first visit on. Without an entry of
 * its name among the `steps` it draws nothing.
 */
export const WizardStep = forwardRef<HTMLFormElement, WizardStepProps>(function WizardStep(
  { value, validate, keepMounted = true, className, children, onSubmitCapture, ...props },
  forwardedRef,
) {
  const wizard = useParent("WizardStep");
  const { entries, register, look } = wizard;
  const title = entries.find((entry) => entry.value === value)?.title;
  const isCurrent = wizard.value === value;
  const [seen, setSeen] = useState(isCurrent);
  if (isCurrent && !seen) setSeen(true);

  const form = useRef<HTMLFormElement>(null);
  const ref = useMergedRefs(form, forwardedRef);
  const probe = useRef<BaseField.Root.Actions>(null);
  const typed = useRef<WizardStepValues>({});
  const read = useStableCallback(() => {
    const values: Record<string, unknown> = {};
    for (const [name, entry] of new FormData(form.current ?? undefined)) {
      // This is what a file input without a file sends.
      if (typeof entry !== "string" && !entry.name && !entry.size) continue;
      values[name] = name in values ? [values[name], entry].flat() : entry;
    }
    probe.current?.validate();
    for (const [name, answer] of Object.entries(typed.current)) {
      if (answer !== undefined) values[name] = answer;
    }
    return values;
  });
  useIsomorphicLayoutEffect(() => register(value, { form, read }), [value, register, read]);

  // In an effect, when the controls have taken up what was chosen. Most of Base UI's send no event of their
  // own, but a press or a key came before it, also in a list that opens elsewhere in the page.
  const [changes, noticeChange] = useReducer((count: number) => count + 1, 0);
  useEffect(() => {
    if (changes > 0) look();
  }, [changes, look]);
  const watch = entries.some(({ skip }) => skip) ? () => noticeChange() : undefined;

  if (title === undefined || !(isCurrent || (seen && keepMounted))) return null;
  return (
    <StepContext.Provider value={value}>
      <Form
        ref={ref}
        aria-label={title}
        // A press before the scripts are there would load the page again with all answers in its address. A
        // form for a dialog goes nowhere.
        method="dialog"
        tabIndex={-1}
        {...(mergeProps<"form">(
          { onClick: watch, onChange: watch, onKeyUp: watch },
          props as ComponentPropsWithoutRef<"form">,
        ) as object)}
        id={wizard.formId(value)}
        data-slot="wizard-step"
        data-current={isCurrent ? "" : undefined}
        hidden={!isCurrent}
        errors={wizard.wrong[value] as Record<string, string | string[]> | undefined}
        onSubmitCapture={(event) => {
          onSubmitCapture?.(event);
          wizard.forget();
        }}
        onFormSubmit={() => wizard.check(validate)}
        className={mergeClassName(
          cn(
            "min-w-0 focus:outline-hidden",
            !isCurrent && "hidden",
            isCurrent &&
              wizard.way && [
                "transition-[opacity,translate] duration-150 ease-out starting:opacity-0 motion-reduce:transition-none",
                shifts[wizard.way],
              ],
          ),
          className,
        )}
      >
        {/* Draws nothing: a Field's `validate` gets the answers of all Fields, each of its own type. */}
        <BaseField.Root
          actionsRef={probe}
          validate={(_, all) => {
            typed.current = all;
            return null;
          }}
          render={<span hidden data-slot="wizard-step-values" />}
        />
        {children}
      </Form>
    </StepContext.Provider>
  );
});

export interface WizardTitleOwnProps {
  /** Which heading it is. Default `2`. */
  headingLevel?: 1 | 2 | 3 | 4 | 5 | 6 | undefined;
}

export type WizardTitleProps = WizardTitleOwnProps & PartProps<"h2">;

/**
 * The heading of a step: its title from `steps`, or what you put in. It gets the focus when people come to the
 * step, and screen readers hear with it how far they are.
 */
export const WizardTitle = forwardRef<HTMLElement, WizardTitleProps>(function WizardTitle(
  { headingLevel = 2, children, ...props },
  ref,
) {
  const { path, value, labels } = useParent("WizardTitle");
  const own = useContext(StepContext) ?? value;
  const at = path.findIndex((step) => step.value === own);
  return usePart(
    `h${headingLevel}` as "h2",
    "wizard-title",
    "m-0 scroll-mt-[calc(max(0px,var(--glowyx-sticky-top,var(--glowyx-inset-top,0px))-var(--glowyx-kept-top,0px))+1rem)] text-balance font-semibold text-xl leading-tight tracking-tight wrap-break-word focus:outline-hidden",
    {
      ...props,
      children: (
        <>
          {path.length > 1 && at >= 0 && (
            <span data-slot="wizard-title-position" className="sr-only">
              {labels.position(at + 1, path.length)}:{" "}
            </span>
          )}
          {children ?? path[at]?.title}
        </>
      ),
    },
    ref,
    { tabIndex: -1 },
  );
});

export type WizardActionsProps = PartProps<"div">;

/** Back and Next, with what is wrong with the whole above them. They stand below the steps, once for all. */
export const WizardActions = forwardRef<HTMLElement, WizardActionsProps>(function WizardActions(
  { children, ...props },
  ref,
) {
  const { message } = useParent("WizardActions");
  return usePart(
    "div",
    "wizard-actions",
    // At the start: beside a long list of steps there is more room below the step than the buttons take.
    "flex min-w-0 flex-wrap content-start items-center gap-3 border-border border-t pt-5",
    {
      ...props,
      children: (
        <>
          {message && (
            <p
              role="alert"
              data-slot="wizard-message"
              className="m-0 min-w-0 basis-full text-destructive text-sm wrap-break-word"
            >
              {message}
            </p>
          )}
          {children ?? (
            <>
              <WizardBack />
              <WizardNext />
            </>
          )}
        </>
      ),
    },
    ref,
  );
});

export type WizardBackProps = ButtonProps;

/** Goes one step back, and never checks. In the first step there is none. */
export const WizardBack = forwardRef<HTMLElement, WizardBackProps>(function WizardBack(
  { children, className, onClick, disabled, ...props },
  ref,
) {
  const { isFirst, previous, busy, labels } = useParent("WizardBack");
  if (isFirst) return null;
  return (
    <Button
      ref={ref}
      variant="ghost"
      data-slot="wizard-back"
      {...props}
      disabled={disabled || busy === "complete"}
      className={mergeClassName("-ms-3", className)}
      onClick={(event) => {
        onClick?.(event);
        if (!event.defaultPrevented) previous();
      }}
    >
      {children ?? labels.back}
    </Button>
  );
});

export type WizardNextProps = Omit<ButtonProps, "type" | "form">;

/** Checks the step and goes on, or finishes in the last one. Enter in a field does the same. */
export const WizardNext = forwardRef<HTMLElement, WizardNextProps>(function WizardNext(
  { children, className, onClick, loading, ...props },
  ref,
) {
  const { value, isLast, pending, labels, formId } = useParent("WizardNext");
  return (
    <Button
      ref={ref}
      data-slot="wizard-next"
      {...props}
      type="submit"
      form={formId(value)}
      loading={loading || pending}
      className={mergeClassName("ms-auto min-w-[min(7rem,100%)]", className)}
      onClick={(event) => {
        onClick?.(event);
        // The second press of a double click would check the next step, which nobody has seen yet.
        if (event.detail > 1) event.preventDefault();
      }}
    >
      {children ?? (isLast ? labels.finish : labels.next)}
    </Button>
  );
});

export interface WizardSummaryOwnProps {
  /**
   * What to show of each step, by its name: a function of its answers that gives the names of the answers and
   * the answers as people should read them.
   */
  answers?:
    | Readonly<Record<string, (values: WizardStepValues) => Readonly<Record<string, ReactNode>>>>
    | undefined;
  /** Which headings the titles of the steps are. Default `3`. */
  headingLevel?: 2 | 3 | 4 | 5 | 6 | undefined;
}

export type WizardSummaryProps = WizardSummaryOwnProps & Omit<PartProps<"div">, "children">;

/**
 * The answers of all steps before this one, each with a button that goes there to change them. From there the
 * way on leads straight back.
 */
export const WizardSummary = forwardRef<HTMLElement, WizardSummaryProps>(function WizardSummary(
  { answers = {}, headingLevel = 3, ...props },
  ref,
) {
  const { path, value, values, change, labels, busy } = useParent("WizardSummary");
  const own = useContext(StepContext) ?? value;
  const at = path.findIndex((step) => step.value === own);
  const Heading = `h${headingLevel}` as "h3";
  const read = (answer: ReactNode) => {
    if (typeof answer === "boolean") return answer ? labels.yes : labels.no;
    const isList = Array.isArray(answer) && answer.every((each) => typeof each !== "object");
    return isList ? answer.join(", ") : answer;
  };
  return usePart(
    "div",
    "wizard-summary",
    "flex min-w-0 flex-col",
    {
      ...props,
      children: path.slice(0, Math.max(0, at)).map((step) => (
        <section
          key={step.value}
          data-slot="wizard-summary-step"
          className="flex min-w-0 flex-col gap-3 border-border border-t py-5 first:border-t-0 first:pt-0 last:pb-0"
        >
          <div
            data-slot="wizard-summary-header"
            className="flex min-w-0 items-baseline justify-between gap-4"
          >
            <Heading
              data-slot="wizard-summary-title"
              className="m-0 min-w-0 font-medium text-base leading-snug wrap-break-word"
            >
              {step.title}
            </Heading>
            <Button
              variant="link"
              size="sm"
              data-slot="wizard-summary-change"
              disabled={busy === "complete"}
              onClick={() => change(step.value)}
              className="h-auto shrink-0 px-0 py-1"
            >
              {labels.change}{" "}
              <span data-slot="wizard-summary-change-title" className="sr-only">
                {step.title}
              </span>
            </Button>
          </div>
          {answers[step.value] && (
            <DescriptionList
              layout="side"
              items={Object.entries(answers[step.value]?.(values[step.value] ?? {}) ?? {}).map(
                ([term, answer]) => ({ term, value: read(answer) }),
              )}
            />
          )}
        </section>
      )),
    },
    ref as ForwardedRef<HTMLElement>,
  );
});
