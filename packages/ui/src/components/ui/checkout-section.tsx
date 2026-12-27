"use client";

import { mergeProps } from "@base-ui/react/merge-props";
import { cn } from "cn";
import { CheckIcon, TriangleAlertIcon } from "lucide-react";
import {
  Children,
  createContext,
  type ForwardedRef,
  Fragment,
  forwardRef,
  isValidElement,
  type ReactNode,
  useContext,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  version,
} from "react";
import { useAsyncAction } from "../../hooks/use-async-action.js";
import { useControllableState } from "../../hooks/use-controllable-state.js";
import { useIsomorphicLayoutEffect } from "../../hooks/use-isomorphic-layout-effect.js";
import { useMergedRefs } from "../../hooks/use-merged-refs.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { useStableCallback } from "../../hooks/use-stable-callback.js";
import { mergeClassName } from "../../lib/merge-class-name.js";
import { typeOf } from "../../lib/unwrap-element.js";
import { Button, type ButtonProps } from "./button.js";
import {
  Collapsible,
  CollapsibleContent,
  type CollapsibleContentProps,
  type CollapsibleProps,
} from "./collapsible.js";

/** Where a step stands. */
export type CheckoutSectionStatus = "waiting" | "open" | "done" | "error";

export interface CheckoutLabels {
  /** Read after the name of a step that is done. Default "done". */
  done: string;
  /** Read after the name of a step whose turn is still to come. Default "still to come". */
  waiting: string;
  /** Shown beside the name of a step that has to be looked at again. Default "Needs another look". */
  error: string;
}

const defaultLabels: CheckoutLabels = {
  done: "done",
  waiting: "still to come",
  error: "Needs another look",
};

interface CheckoutContextValue {
  value: string | null;
  completed: readonly string[];
  flow: "linear" | "free";
  numbered: boolean;
  order: readonly string[];
  words: CheckoutLabels;
  open: (step: string) => void;
  finish: (step: string) => void;
  /** Looks up again which steps there are. */
  measure: () => void;
  /** Whether the first frame has been drawn. What opens before is what the page came with. */
  settled: boolean;
}

const CheckoutContext = createContext<CheckoutContextValue | null>(null);

function useCheckout(part: string): CheckoutContextValue {
  const checkout = useContext(CheckoutContext);
  if (!checkout) throw new Error(`${part} belongs inside a <Checkout>.`);
  return checkout;
}

const none: readonly string[] = [];
const sameList = (a: readonly string[], b: readonly string[]) =>
  a.length === b.length && a.every((step, i) => step === b[i]);

/**
 * The steps among the children, for a server and the first paint. One in a component of the page's own
 * can't be seen from here; the document tells about it afterwards.
 */
function stepsIn(children: ReactNode): string[] {
  return Children.toArray(children).flatMap((child) => {
    if (!isValidElement<{ value?: string; children?: ReactNode }>(child)) return [];
    const { props } = child;
    const type = typeOf(child);
    if (type === CheckoutSection) return props.value === undefined ? [] : [props.value];
    return type === Fragment || typeof type === "string" ? stepsIn(props.children) : [];
  });
}

/** How long the steps are watched while they fold and open, which takes 150 ms after a frame or two. */
const FOLDING = 600;

/** Scrolls to what has the focus, only as far as needed, and stays there while the step above folds. */
function bringIntoView(title: HTMLElement, root: HTMLElement) {
  title.scrollIntoView?.({ block: "nearest" });
  if (typeof ResizeObserver === "undefined") return;
  const observer = new ResizeObserver(() => {
    const { activeElement } = title.getRootNode() as Document | ShadowRoot;
    if (activeElement === title) title.scrollIntoView({ block: "nearest" });
  });
  observer.observe(root);
  setTimeout(() => observer.disconnect(), FOLDING);
}

export interface CheckoutOwnProps {
  /** The step that is open, when you hold it. `null` is none. */
  value?: string | null | undefined;
  /** The step that is open at the start. Default: the first that isn't done. */
  defaultValue?: string | null | undefined;
  /** Called with the step that opens, and with `null` when the last one is done. */
  onValueChange?: ((value: string | null) => void) | undefined;
  /** The steps that are done, when you hold them. */
  completed?: readonly string[] | undefined;
  /** The steps that are done at the start. Default none. */
  defaultCompleted?: readonly string[] | undefined;
  /** Called with all steps that are done, when one more is. */
  onCompletedChange?: ((completed: string[]) => void) | undefined;
  /**
   * `"linear"` opens one step after another, and later ones wait. `"free"` has all of them open, for
   * a checkout on a single page. Default `"linear"`.
   */
  flow?: "linear" | "free" | undefined;
  /** Puts a round number before each title. Default `true`. */
  numbered?: boolean | undefined;
  /** The words, for another language. */
  labels?: Partial<CheckoutLabels> | undefined;
}

export type CheckoutProps = CheckoutOwnProps & Omit<PartProps<"div">, "defaultValue">;

/** The steps of a checkout. It knows which one is open and which are done. */
export const Checkout = forwardRef<HTMLDivElement, CheckoutProps>(function Checkout(
  {
    value,
    defaultValue,
    onValueChange,
    completed: completedProp,
    defaultCompleted = none,
    onCompletedChange,
    flow = "linear",
    numbered = true,
    labels,
    children,
    ...props
  },
  forwardedRef,
) {
  const root = useRef<HTMLElement>(null);
  const ref = useMergedRefs<HTMLElement>(root, forwardedRef as ForwardedRef<HTMLElement>);
  // undefined while nobody has chosen: the first step that isn't done.
  const [chosen, setChosen] = useControllableState<string | null | undefined>({
    value,
    defaultValue,
    onValueChange: (next) => onValueChange?.(next ?? null),
  });
  const [completed, setCompleted] = useControllableState<readonly string[]>({
    value: completedProp,
    defaultValue: defaultCompleted,
    onValueChange: (next) => onCompletedChange?.([...next]),
    name: "completed",
  });

  const [found, setFound] = useState<readonly string[] | null>(null);
  const seen = stepsIn(children);
  const order = found ?? seen;
  const sections = () =>
    [...(root.current?.querySelectorAll<HTMLElement>("[data-slot=checkout-section]") ?? [])].filter(
      (section) => section.closest("[data-slot=checkout]") === root.current,
    );
  const stepOf = (section: HTMLElement) => section.dataset.step ?? "";
  const measure = useStableCallback(() => {
    const steps = sections().map(stepOf);
    if (!sameList(steps, order)) setFound(steps);
  });
  // At every render: a step may have come, gone or changed places.
  useIsomorphicLayoutEffect(measure);

  const first = order.find((step) => !completed.includes(step)) ?? null;
  // A step can be left out while it is open, as delivery is by somebody who comes to the shop.
  const isGone = value === undefined && chosen != null && order.length > 0;
  const [finished, setFinished] = useState<{ step: string } | null>(null);
  const known = chosen === undefined || (isGone && !order.includes(chosen)) ? first : chosen;
  // A finished step stays open until it is settled where to go: it is done, but not left yet.
  const current = chosen === undefined && finished ? finished.step : known;

  /** Whether the change to come is one that somebody asked for here, so that the focus goes along. */
  const asked = useRef(false);
  const open = useStableCallback((step: string) => {
    asked.current = true;
    setChosen(step);
  });

  const finish = useStableCallback((step: string) => {
    setCompleted((last) => (last.includes(step) ? last : [...last, step]));
    setFinished({ step });
  });
  const goOn = useStableCallback((step: string) => {
    setFinished(null);
    // Somebody may have opened another one meanwhile.
    if (current !== step) return;
    const next = sections().find(
      (section) =>
        stepOf(section) !== step &&
        (!completed.includes(stepOf(section)) || section.dataset.status === "error"),
    );
    asked.current = true;
    setChosen(next ? stepOf(next) : null);
  });
  // After the page has drawn what it made of the answers: they may have made a later step wrong.
  useEffect(() => {
    if (finished) goOn(finished.step);
  }, [finished, goOn]);

  const last = useRef(current);
  const moveFocus = useStableCallback((from: string | null) => {
    const { activeElement } = (root.current?.getRootNode() ?? {}) as Partial<Document>;
    const isHere = asked.current || root.current?.contains(activeElement ?? null);
    asked.current = false;
    // The page changed the step by itself, while people are somewhere else.
    if (!isHere || !root.current) return;
    const step = current ?? from;
    const title = sections()
      .find((section) => stepOf(section) === step)
      ?.querySelector<HTMLElement>("[data-slot=checkout-section-title]");
    if (!title) return;
    title.focus({ preventScroll: true });
    bringIntoView(title, root.current);
  });
  useIsomorphicLayoutEffect(() => {
    const from = last.current;
    last.current = current;
    if (from !== current) moveFocus(from);
  }, [current, moveFocus]);

  // Steps in components of the page's own are found once they are in the document. The one that opens
  // then is what the page came with: nothing moves. One that comes later unfolds, as the open one folds.
  const [settled, setSettled] = useState(false);
  useEffect(() => {
    const frame = requestAnimationFrame(() => setSettled(true));
    return () => cancelAnimationFrame(frame);
  }, []);

  const steps = order.join("\n");
  const context = useMemo(
    () => ({
      value: current,
      completed,
      flow,
      numbered,
      order: steps.split("\n"),
      words: { ...defaultLabels, ...labels },
      open,
      finish,
      measure,
      settled,
    }),
    [current, completed, flow, numbered, steps, labels, open, finish, measure, settled],
  );
  return usePart(
    "div",
    "checkout",
    "@container w-full min-w-0",
    {
      ...props,
      children: <CheckoutContext.Provider value={context}>{children}</CheckoutContext.Provider>,
    },
    ref as ForwardedRef<HTMLElement>,
    { "data-flow": flow },
  );
});

interface SectionContextValue {
  step: string;
  status: CheckoutSectionStatus;
  isOpen: boolean;
  /** Of the words in the heading, whose own id is the page's to give. */
  titleId: string;
  /** The Continue button of the step, and what it does. */
  go: {
    current: { button: HTMLButtonElement | null; run: (form: HTMLFormElement) => void } | null;
  };
}

const SectionContext = createContext<SectionContextValue | null>(null);

function useSection(part: string): SectionContextValue {
  const section = useContext(SectionContext);
  if (!section) throw new Error(`${part} belongs inside a <CheckoutSection>.`);
  return section;
}

export interface CheckoutSectionOwnProps {
  /** The name of the step, the same in `value` and `completed` of the Checkout. */
  value: string;
  /**
   * Where the step stands. Worked out from the Checkout; set `"error"` when a finished step has to be
   * looked at again. An open step stays open whatever this says.
   */
  status?: CheckoutSectionStatus | undefined;
}

export type CheckoutSectionProps = CheckoutSectionOwnProps &
  Omit<CollapsibleProps, "open" | "defaultOpen" | "onOpenChange" | "disabled">;

/** One step: its title, what was entered, and the fields. */
export const CheckoutSection = forwardRef<HTMLDivElement, CheckoutSectionProps>(
  function CheckoutSection({ value, status: given, className, ...props }, ref) {
    const checkout = useCheckout("CheckoutSection");
    const { flow, completed, measure } = checkout;
    const isFree = flow === "free";
    const isOpen = isFree || checkout.value === value || given === "open";
    const isDone = completed.includes(value);
    let status: CheckoutSectionStatus = given ?? (isDone ? "done" : "waiting");
    if (isOpen && status !== "error" && !(isFree && status === "done")) status = "open";

    useIsomorphicLayoutEffect(() => {
      measure();
      // Later: it is still in the document now.
      return () => queueMicrotask(measure);
    }, [measure, value]);

    const titleId = useId();
    const go = useRef<SectionContextValue["go"]["current"]>(null);
    const context = useMemo(
      () => ({ step: value, status, isOpen, titleId, go }),
      [value, status, isOpen, titleId],
    );
    return (
      <SectionContext.Provider value={context}>
        <Collapsible
          ref={ref}
          render={<section />}
          aria-labelledby={titleId}
          aria-current={isOpen && !isFree ? "step" : undefined}
          data-status={status}
          {...props}
          data-slot="checkout-section"
          data-step={value}
          open={isOpen}
          // Asked for by a wrong field in a closed step, when the form around all of them is sent.
          onOpenChange={(open) => open && checkout.open(value)}
          className={mergeClassName(
            "border-border py-(--glowyx-checkout-section-pad,--spacing(5)) not-first:border-t first:pt-0 last:pb-0",
            className,
          )}
        />
      </SectionContext.Provider>
    );
  },
);

const markClasses: Record<CheckoutSectionStatus, string> = {
  waiting: "border-input text-muted-foreground",
  open: "border-(color:--glowyx-checkout-section-fill,--theme(--color-primary)) bg-(--glowyx-checkout-section-fill,--theme(--color-primary)) text-primary-foreground",
  done: "border-primary text-primary",
  error: "border-destructive text-destructive",
};

export interface CheckoutSectionTitleOwnProps {
  /** Which heading it is, for the outline of your page. Default `2`. */
  headingLevel?: 1 | 2 | 3 | 4 | 5 | 6 | undefined;
}

export type CheckoutSectionTitleProps = CheckoutSectionTitleOwnProps &
  Omit<PartProps<"h2">, "render">;

/** The name of the step, with its number and where it stands. It takes the focus when the step opens. */
export const CheckoutSectionTitle = forwardRef<HTMLHeadingElement, CheckoutSectionTitleProps>(
  function CheckoutSectionTitle({ headingLevel = 2, children, ...props }, ref) {
    const { numbered, order, words } = useCheckout("CheckoutSectionTitle");
    const { step, status, titleId } = useSection("CheckoutSectionTitle");
    const place = order.indexOf(step) + 1;
    const number = numbered && place > 0 ? String(place) : "";
    const Mark = status === "done" ? CheckIcon : status === "error" ? TriangleAlertIcon : null;
    return usePart(
      `h${headingLevel}`,
      "checkout-section-title",
      cn(
        "relative flex min-w-0 items-start gap-3 rounded-sm font-semibold text-base/7",
        "scroll-mt-[calc(max(0px,var(--glowyx-sticky-top,var(--glowyx-inset-top,0px))-var(--glowyx-kept-top,0px))+1rem)] scroll-mb-4",
        "focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring focus-visible:ring-offset-4 focus-visible:ring-offset-background",
        status === "waiting" && "text-muted-foreground",
      ),
      {
        ...props,
        children: (
          <>
            {numbered && (
              <span
                data-slot="checkout-section-mark"
                aria-hidden="true"
                className={cn(
                  "flex size-7 shrink-0 items-center justify-center rounded-full border font-semibold text-sm tabular-nums [print-color-adjust:exact] [&>svg]:size-4",
                  "forced-colors:border-[CanvasText]",
                  status === "open" &&
                    "forced-colors:bg-[Highlight] forced-colors:text-[HighlightText]",
                  markClasses[status],
                )}
              >
                {Mark ? <Mark /> : number}
              </span>
            )}
            <span
              id={titleId}
              data-slot="checkout-section-words"
              className="min-w-0 wrap-break-word"
            >
              {number && (
                <>
                  <span data-slot="checkout-section-number" className="sr-only">
                    {number},
                  </span>{" "}
                </>
              )}
              <span id={`${titleId}-name`} data-slot="checkout-section-name">
                {children}
              </span>
              {!numbered && Mark && (
                <Mark
                  data-slot="checkout-section-icon"
                  aria-hidden="true"
                  className={cn(
                    "ms-2 inline size-4 align-[-0.125em]",
                    status === "error" ? "text-destructive" : "text-primary",
                  )}
                />
              )}
              {status !== "open" && (
                <span data-slot="checkout-section-told" className="sr-only">
                  , {status !== "error" && words[status]}
                </span>
              )}
              {status === "error" && (
                <>
                  {" "}
                  <span
                    data-slot="checkout-section-state"
                    className="ms-1 inline-block font-medium text-destructive text-sm/7"
                  >
                    {words.error}
                  </span>
                </>
              )}
            </span>
          </>
        ),
      },
      ref as ForwardedRef<HTMLElement>,
      // Only a script brings the focus here.
      { tabIndex: -1 },
    );
  },
);

/** Below the title's words, past its number. The fields use the full width of a phone. */
const indent = "ps-10";

export interface CheckoutSectionSummaryOwnProps {
  /** The word on the button that opens the step again. Its name has the title after it. Default "Change". */
  changeLabel?: string | undefined;
}

export type CheckoutSectionSummaryProps = CheckoutSectionSummaryOwnProps & PartProps<"div">;

/** What was entered, with a button to change it. It shows once the step is done and folded. */
export const CheckoutSectionSummary = forwardRef<HTMLDivElement, CheckoutSectionSummaryProps>(
  function CheckoutSectionSummary({ changeLabel = "Change", children, ...props }, ref) {
    const { numbered, open } = useCheckout("CheckoutSectionSummary");
    const { step, status, isOpen, titleId } = useSection("CheckoutSectionSummary");
    const element = usePart(
      "div",
      "checkout-section-summary",
      // The button goes below where there is little room, or what was entered had one letter in a row.
      cn(
        "mt-1 flex min-w-0 flex-wrap items-start justify-between gap-x-3 text-sm",
        numbered && indent,
      ),
      {
        ...props,
        children: (
          <>
            <div
              data-slot="checkout-section-entered"
              className="min-w-0 flex-[1_1_7rem] py-1.5 text-muted-foreground wrap-anywhere"
            >
              {children}
            </div>
            <Button
              id={`${titleId}-change`}
              data-slot="checkout-section-change"
              variant="ghost"
              size="sm"
              aria-labelledby={`${titleId}-change ${titleId}-name`}
              className="-me-3 shrink-0"
              onClick={() => open(step)}
            >
              {changeLabel}
            </Button>
          </>
        ),
      },
      ref as ForwardedRef<HTMLElement>,
    );
    return !isOpen && (status === "done" || status === "error") ? element : null;
  },
);

/** React 19 takes a boolean, and React 18 only a text. */
const inert = { inert: Number.parseInt(version, 10) < 19 ? "" : true } as object;

const isWrong = (field: Element) =>
  "validity" in field &&
  (field as HTMLInputElement).willValidate &&
  !(field as HTMLInputElement).validity.valid;

export type CheckoutSectionContentProps = Omit<
  CollapsibleContentProps,
  "keepMounted" | "hiddenUntilFound"
>;

/**
 * The fields of the step. They stay in the page while it is folded, so nothing that was typed is lost,
 * nor what a payment provider's frame holds.
 */
export const CheckoutSectionContent = forwardRef<HTMLDivElement, CheckoutSectionContentProps>(
  function CheckoutSectionContent({ className, children, ...props }, ref) {
    const { numbered, settled } = useCheckout("CheckoutSectionContent");
    const { isOpen, go } = useSection("CheckoutSectionContent");
    return (
      <CollapsibleContent
        ref={ref}
        className={(state) =>
          cn(
            typeof className === "function" ? className(state) : className,
            !settled && "duration-0",
          )
        }
        {...(isOpen ? undefined : inert)}
        {...mergeProps<"div">(
          {
            // A form of this step has been sent, by its Continue button or with Enter.
            onSubmit: (event) => {
              const form = event.target as HTMLFormElement;
              const { button, run } = go.current ?? {};
              if (!run || button?.form !== form) return;
              event.preventDefault();
              // The form has shown what is wrong by now, and has the focus there.
              if (![...form.elements].some(isWrong)) run(form);
            },
          },
          props as object,
        )}
        data-slot="checkout-section-content"
        keepMounted
      >
        <div data-slot="checkout-section-fields" className={cn("pt-4", numbered && "@md:ps-10")}>
          {children}
        </div>
      </CollapsibleContent>
    );
  },
);

export interface CheckoutSectionContinueOwnProps {
  /**
   * Saves the step. Return a promise and the button waits for it. With `false`, or a rejection, the
   * step stays open. It gets what stands in the form around the button.
   */
  onContinue?: ((data: FormData) => unknown) | undefined;
  /** Called with what `onContinue` threw. Without it the error is reported as one that nobody caught. */
  onContinueError?: ((error: unknown) => void) | undefined;
}

export type CheckoutSectionContinueProps = CheckoutSectionContinueOwnProps &
  Omit<ButtonProps, "type">;

/**
 * Checks the fields of the step, saves them and goes to the first step that isn't done. With
 * `flow="free"` it isn't drawn: there the page has one button for everything.
 */
export const CheckoutSectionContinue = forwardRef<HTMLElement, CheckoutSectionContinueProps>(
  function CheckoutSectionContinue(
    { onContinue, onContinueError, className, children = "Continue", ...props },
    forwardedRef,
  ) {
    const { flow, finish } = useCheckout("CheckoutSectionContinue");
    const { step, isOpen, go } = useSection("CheckoutSectionContinue");
    const button = useRef<HTMLButtonElement>(null);
    const ref = useMergedRefs<HTMLElement>(button as { current: HTMLElement | null }, forwardedRef);
    const { run, pending } = useAsyncAction<unknown, [FormData]>((_, data) => onContinue?.(data), {
      onSuccess: (answer) => {
        if (answer !== false) finish(step);
      },
      onError: (error) => {
        if (onContinueError) onContinueError(error);
        else if (typeof reportError === "function") reportError(error);
        else console.error(error);
      },
    });
    // eslint-disable-next-line -- a ref of the section, which its fields read when their form is sent
    useIsomorphicLayoutEffect(() => {
      // eslint-disable-next-line -- a ref of the section, which its fields read when their form is sent
      go.current = { button: button.current, run: (form) => void run(new FormData(form)) };
      return () => {
        go.current = null;
      };
    });

    if (flow === "free") return null;
    return (
      <Button
        ref={ref}
        data-slot="checkout-section-continue"
        className={mergeClassName("mt-6 w-full @md:w-auto", className)}
        {...mergeProps<"button">(
          {
            onClick: (event) => {
              const { form } = event.currentTarget;
              const content = event.currentTarget.closest("[data-slot=checkout-section-content]");
              // A form of the step's own: it checks its fields, and we go on when it is sent.
              if (form && content?.contains(form)) return;
              // One around all steps must not be sent yet. Enter in a field presses the first button
              // of the form, which may be that of a step that is folded.
              event.preventDefault();
              if (!isOpen) return;
              const wrong = [...(content?.querySelectorAll("input,select,textarea") ?? [])].find(
                isWrong,
              );
              if (wrong) (wrong as HTMLInputElement).reportValidity();
              else void run(form ? new FormData(form) : new FormData());
            },
          },
          props as object,
        )}
        type="submit"
        loading={props.loading || pending}
      >
        {children}
      </Button>
    );
  },
);
