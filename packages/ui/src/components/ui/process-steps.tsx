"use client";

import { cn } from "cn";
import {
  CheckIcon,
  ChevronDownIcon,
  HandIcon,
  type LucideIcon,
  MinusIcon,
  SquareIcon,
  XIcon,
} from "lucide-react";
import {
  createContext,
  type ForwardedRef,
  Fragment,
  forwardRef,
  isValidElement,
  type ReactElement,
  type ReactNode,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { useAnnounce } from "../../hooks/use-announce.js";
import { useElapsed } from "../../hooks/use-elapsed.js";
import { useFormatLocale } from "../../hooks/use-format-locale.js";
import { useIsomorphicLayoutEffect } from "../../hooks/use-isomorphic-layout-effect.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { formatDuration } from "../../lib/duration-format.js";
import { mergeClassName } from "../../lib/merge-class-name.js";
import { type RunStatus, runStatusLabels, toRunStatus } from "../../lib/run-status.js";
import type { InstantLike } from "../../lib/time-zone.js";
import { typeOf, unwrapElement } from "../../lib/unwrap-element.js";
import { CircularProgress } from "./circular-progress.js";
import {
  Collapsible,
  CollapsibleContent,
  type CollapsibleContentProps,
  type CollapsibleProps,
  CollapsibleTrigger,
} from "./collapsible.js";

/** Where a step is. `waiting`: it needs a person to go on. `skipped`: it won't run. */
export type ProcessStepStatus = RunStatus | "skipped";

/** What ProcessStepsSummary says something about. */
export interface ProcessStepsPlace {
  /**
   * The step that counts most now, from 1: a failed one, one that waits, one that runs, the next. 0
   * while there are none.
   */
  step: number;
  count: number;
  /** Its title, when that is text. */
  title: string | undefined;
  /** How it stands with it. `done` only when all of them are, or are skipped. */
  status: ProcessStepStatus;
}

/** The words of ProcessSteps. */
export interface ProcessStepsLabels {
  /** The word for each state, read after a step's title. */
  status: Partial<Record<ProcessStepStatus, string>>;
  /** Read after the title of a running step whose `progress` is known. Default `"Running, 40%"`. */
  progress: (percent: string) => string;
  /** The line of ProcessStepsSummary, which is also what is said aloud. */
  summary: (place: ProcessStepsPlace) => string;
  /** The row that finished steps fold into. Default `"12 done"`. */
  folded: (count: number) => string;
}

const words: ProcessStepsLabels & { status: Record<ProcessStepStatus, string> } = {
  status: { ...runStatusLabels, skipped: "Skipped" },
  progress: (percent) => `Running, ${percent}`,
  summary: ({ step, count, title, status }) => {
    if (count === 0) return "No steps yet";
    if (status === "done") return count === 1 ? "Done" : `All ${count} steps are done`;
    const where = `Step ${step} of ${count}`;
    const what = title ? `: ${title}` : "";
    if (status === "error") return `${where} failed${what}`;
    if (status === "stopped") return `${where} was stopped${what}`;
    if (status === "waiting") return `${where} is waiting for you${what}`;
    return `${where}${what}`;
  },
  folded: (count) => `${count} done`,
};

export interface ProcessStepsOwnProps {
  /**
   * Below each other, or side by side. Side by side needs 7rem for each step, and where there is less
   * they stand below each other. Default `"vertical"`.
   */
  orientation?: "vertical" | "horizontal" | undefined;
  /** How much room a step takes. Default `"comfortable"`. */
  density?: "comfortable" | "compact" | undefined;
  /** What runs, such as `"Deploy of main"`. Names the list for screen readers. */
  label?: string | undefined;
  /** Folds the finished steps at the start into one row, `"12 done"`, from three of them on. Default `false`. */
  foldDone?: boolean | undefined;
  /**
   * Whether each step is said aloud as it begins. Without it, only the end, a failure and a step that
   * waits for somebody are. Default `false`.
   */
  announceSteps?: boolean | undefined;
  /** The words, for another language. */
  labels?: Partial<ProcessStepsLabels> | undefined;
  /** For the percentages and durations. Default the visitor's own. */
  locale?: Intl.LocalesArgument | undefined;
  /** `ProcessStep`s, straight in it: a fragment is fine. And a `ProcessStepsSummary`, before or after them. */
  children?: ReactNode | undefined;
}

export type ProcessStepsProps = ProcessStepsOwnProps & Omit<PartProps<"div">, "aria-label">;

interface List {
  density: "comfortable" | "compact";
  words: typeof words;
  locale: Intl.LocalesArgument | undefined;
  place: ProcessStepsPlace;
  /** Marks what `rowCss` puts side by side. Undefined below each other. */
  row: string | undefined;
}

const ListContext = createContext<List | null>(null);

function useList(part: string): List {
  const list = useContext(ListContext);
  if (!list) throw new Error(`Glowyx UI: ${part} must be inside ProcessSteps.`);
  return list;
}

/** Whether the job ended before this step, which then never comes to its turn. */
const EndedContext = createContext(false);

interface Step {
  status: ProcessStepStatus;
  progress: number | null | undefined;
  hasContent: boolean;
}
const StepContext = createContext<Step | null>(null);

interface Child {
  key: string;
  node: ReactNode;
}

/** The children without the fragments around them, each with a key of its own. */
function flat(children: ReactNode, path = ""): Child[] {
  return (Array.isArray(children) ? children : [children]).flatMap((given: ReactNode, at) => {
    const node = unwrapElement(given);
    if (node == null || typeof node === "boolean") return [];
    const key = `${path}/${isValidElement(node) && node.key !== null ? `$${node.key}` : at}`;
    if (Array.isArray(node)) return flat(node, key);
    if (isValidElement<{ children?: ReactNode }>(node) && node.type === Fragment) {
      return flat(node.props.children, key);
    }
    return [{ key, node }];
  });
}

const isPart = (node: ReactNode, part: unknown): node is ReactElement<{ children?: ReactNode }> =>
  isValidElement(node) && typeOf(node) === part;

/** The text of a node, as far as it can be read without drawing it. */
function textOf(given: ReactNode): string {
  const node = unwrapElement(given);
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(textOf).join("");
  return isValidElement<{ children?: ReactNode }>(node) ? textOf(node.props.children) : "";
}

/** A word from the network that isn't known counts as pending. */
const toStatus = (status: string | undefined): ProcessStepStatus =>
  status === "skipped" ? "skipped" : toRunStatus(status);

/** What people have to know first comes first. */
const urgency: readonly ProcessStepStatus[] = ["error", "waiting", "running", "stopped", "pending"];

function placeIn(steps: readonly { status: ProcessStepStatus; node: ReactNode }[]) {
  const status =
    urgency.find((one) => steps.some((step) => step.status === one)) ??
    (steps.length > 0 ? "done" : "pending");
  const at = steps.findIndex((step) => step.status === status);
  const step = status === "done" ? steps.length : at + 1;
  const node = steps[step - 1]?.node;
  const parts = isValidElement<{ children?: ReactNode }>(node) ? flat(node.props.children) : [];
  const title = parts.find((part) => isPart(part.node, ProcessStepTitle));
  return { step, count: steps.length, title: textOf(title?.node).trim() || undefined, status };
}

/** From so many finished steps on, they fold. Two rows for one would be no gain. */
const FOLD_FROM = 3;

/**
 * What stands below each other by its classes comes side by side here, where each step has 7rem. The
 * width depends on the number of steps, so no class can say it. No & < > or quotes in it: React 18
 * escapes them in a <style>.
 */
function rowCss(count: number): string {
  // Three times, to win over the classes too where those are in no layer, as in styles.css.
  const one = (part: string) => `[data-glowyx-process-${part}=n${count}]`.repeat(3);
  const line = `inset-block:calc(var(--process-mark)/2 - 1px) auto;inset-inline:calc(var(--process-mark) + 0.25rem) 0.25rem;width:auto;height:2px`;
  return [
    `@container process-steps (min-width:${count * 7}rem){`,
    `${one("list")}{grid-auto-flow:column;grid-auto-columns:minmax(0,1fr)}`,
    `${one("step")}{grid-template-columns:minmax(0,1fr);align-content:start;row-gap:0.625rem;padding-block:0}`,
    `${one("step")}::before{${line}}`,
    `${one("step")}::after{${line};scale:0 1;transform-origin:left}`,
    `${one("step")}:dir(rtl)::after{transform-origin:right}`,
    `${one("step")}[data-status=done]::after{scale:1 1}`,
    `${one("body")}{flex-direction:column;align-items:stretch;padding-inline-end:0.75rem}`,
    `${one("title")}{flex:none}`,
    "}",
  ].join("");
}

const densityClasses = {
  comfortable:
    "text-sm/6 [--glowyx-process-gap:0.25rem] [--process-mark:var(--glowyx-process-steps-mark-size,1.5rem)]",
  compact:
    "text-[0.8125rem]/5 [--glowyx-process-gap:0.125rem] [--process-mark:var(--glowyx-process-steps-mark-size,1.25rem)]",
};

/**
 * Follows a job that runs in steps by itself, such as a deploy or an import: what is done, what runs,
 * what failed. It only shows them. For steps that a person walks through, take a stepper.
 *
 * It reads the `status` of the elements in it. Your own component around a ProcessStep is read too when
 * it takes a `status` prop.
 */
export const ProcessSteps = forwardRef<HTMLDivElement, ProcessStepsProps>(function ProcessSteps(
  {
    orientation = "vertical",
    density = "comfortable",
    label,
    foldDone = false,
    announceSteps = false,
    labels,
    locale: localeProp,
    children,
    ...props
  },
  ref,
) {
  const say = { ...words, ...labels, status: { ...words.status, ...labels?.status } };
  const locale = useFormatLocale(localeProp);
  const isNested = useContext(StepContext) !== null;

  const all = flat(children);
  const steps: (Child & { status: ProcessStepStatus; isEnded: boolean })[] = [];
  const above: Child[] = [];
  const below: Child[] = [];
  let isEnded = false;
  for (const child of all) {
    if (isPart(child.node, ProcessStepsSummary)) {
      (steps.length > 0 ? below : above).push(child);
      continue;
    }
    const given = isValidElement<{ status?: string }>(child.node) ? child.node.props.status : "";
    const status = toStatus(given);
    const isOver = isEnded && status === "pending";
    steps.push({ ...child, status: isOver ? "skipped" : status, isEnded });
    if (status === "error" || status === "stopped") isEnded = true;
  }
  const place = placeIn(steps);

  const { announce, region } = useAnnounce();
  const sentence = say.summary(place);
  const { status: now, step } = place;
  const isNews = now === "error" || now === "waiting" || now === "stopped" || now === "done";
  // The state counts and not the sentence, which may only have got another title.
  const state = isNews || (announceSteps && now === "running") ? `${now} ${step}` : "";
  const before = useRef(state);
  useEffect(() => {
    if (before.current === state) return;
    before.current = state;
    // The steps in a step say nothing by themselves: that one fails with them.
    if (!isNested) announce(state && sentence);
  }, [state, sentence, isNested, announce]);

  const [isUnfolded, setIsUnfolded] = useState(false);
  const open = steps.findIndex(({ status }) => status !== "done");
  const done = open < 0 ? steps.length : open;
  const folds = foldDone && done >= FOLD_FROM;
  const shown = folds && !isUnfolded ? steps.slice(done) : steps;
  const count = shown.length + (folds ? 1 : 0);

  const fold = useRef<HTMLButtonElement>(null);
  const hadFocus = useRef<Element | null>(null);
  const foldedBefore = useRef(steps.length - shown.length);
  // No dependencies: what has gone for another reason mustn't be taken for folded later.
  useIsomorphicLayoutEffect(() => {
    const folded = steps.length - shown.length;
    const isGone = hadFocus.current?.isConnected === false;
    // The step that had the focus is in the row now, so the focus goes there too.
    if (isGone && folded > foldedBefore.current) fold.current?.focus({ preventScroll: true });
    if (isGone) hadFocus.current = null;
    foldedBefore.current = folded;
  });

  const row = orientation === "horizontal" && count > 1 ? `n${count}` : undefined;

  return (
    <ListContext.Provider value={{ density, words: say, locale, place, row }}>
      {usePart(
        "div",
        "process-steps",
        "flex w-full min-w-0 flex-col gap-4 text-foreground @container/process-steps",
        {
          ...props,
          children: (
            <>
              {above.map(({ key, node }) => (
                <Fragment key={key}>{node}</Fragment>
              ))}
              <ol
                data-slot="process-steps-list"
                data-glowyx-process-list={row}
                // Safari takes a list without the browser's own numbers for no list.
                // biome-ignore lint/a11y/noRedundantRoles: see above
                role="list"
                aria-label={label}
                className={cn("grid list-none grid-cols-1", densityClasses[density])}
                onFocus={({ target }) => {
                  hadFocus.current = target;
                }}
                onBlur={() => {
                  hadFocus.current = null;
                }}
              >
                {folds && (
                  <Row status="done" row={row}>
                    <button
                      ref={fold}
                      type="button"
                      data-slot="process-steps-fold"
                      aria-expanded={isUnfolded}
                      className={cn(titleClasses, foldableClasses)}
                      onClick={() => setIsUnfolded(!isUnfolded)}
                    >
                      <span>{say.folded(done)}</span>
                      <Chevron />
                    </button>
                  </Row>
                )}
                {shown.map(({ key, node, isEnded }) => (
                  <EndedContext.Provider key={key} value={isEnded}>
                    {node}
                  </EndedContext.Provider>
                ))}
              </ol>
              {below.map(({ key, node }) => (
                <Fragment key={key}>{node}</Fragment>
              ))}
              <span data-slot="process-steps-voice" className="absolute size-0 overflow-hidden">
                {region}
              </span>
              {row && (
                // Spread, because @types/react 18 lacks href and precedence on style; React 19 hoists it.
                <style {...{ href: `glowyx-process-steps-${count}`, precedence: "default" }}>
                  {rowCss(count)}
                </style>
              )}
            </>
          ),
        },
        ref as ForwardedRef<HTMLElement>,
        { "data-orientation": orientation, "data-density": density },
      )}
    </ListContext.Provider>
  );
});

const icons: Partial<Record<ProcessStepStatus, LucideIcon>> = {
  waiting: HandIcon,
  done: CheckIcon,
  error: XIcon,
  stopped: SquareIcon,
  skipped: MinusIcon,
};

/** The fill of each mark. In forced colours the line around it is what is left of it. */
const markClasses: Record<ProcessStepStatus, string> = {
  pending: "border-2 border-input",
  running:
    "shadow-[0_0_0.875rem_color-mix(in_oklab,var(--primary)_calc(var(--glow-dark,0)*55%),transparent)]",
  waiting: "bg-warning text-warning-foreground forced-colors:border",
  done: "bg-success text-success-foreground forced-colors:border",
  error: "bg-destructive text-destructive-foreground forced-colors:border",
  stopped:
    "border border-input bg-muted text-muted-foreground [&>svg]:size-2.5 [&>svg]:fill-current",
  skipped: "border border-input border-dashed text-muted-foreground",
};

function Mark({
  status,
  progress,
}: {
  status: ProcessStepStatus;
  progress: number | null | undefined;
}) {
  const Icon = icons[status];
  return (
    <span
      aria-hidden="true"
      data-slot="process-step-mark"
      className={cn(
        "flex size-(--process-mark) shrink-0 items-center justify-center rounded-full [print-color-adjust:exact] [&>svg]:size-3.5",
        markClasses[status],
      )}
    >
      {status === "running" ? (
        // The words beside the title say the same: it is hidden with the mark.
        <CircularProgress
          size="sm"
          value={progress ?? null}
          aria-label="Progress"
          className="w-full"
        />
      ) : (
        Icon && <Icon strokeWidth={3} />
      )}
    </span>
  );
}

/** The line to the next mark. A fill of its own runs down it when the step is done, and back up. */
const lineClasses = [
  "relative grid min-w-0 grid-cols-[auto_minmax(0,1fr)] gap-x-3",
  "before:absolute before:start-[calc(var(--process-mark)/2-1px)] before:top-[calc(var(--process-mark)+var(--glowyx-process-gap))] before:bottom-(--glowyx-process-gap) before:w-0.5 before:rounded-full before:bg-border last:before:hidden",
  "after:absolute after:start-[calc(var(--process-mark)/2-1px)] after:top-[calc(var(--process-mark)+var(--glowyx-process-gap))] after:bottom-(--glowyx-process-gap) after:w-0.5 after:rounded-full after:bg-success last:after:hidden",
  "after:origin-top after:scale-y-0 data-[status=done]:after:scale-y-100 after:transition-[scale] after:duration-300 after:ease-out motion-reduce:after:transition-none",
  "before:[print-color-adjust:exact] after:[print-color-adjust:exact] forced-colors:before:bg-[GrayText] forced-colors:after:bg-[CanvasText]",
].join(" ");

const gapClasses = { comfortable: "not-last:pb-6", compact: "not-last:pb-3" };

interface RowProps extends PartProps<"li"> {
  status: ProcessStepStatus;
  progress?: number | null | undefined;
  row: string | undefined;
}

/** One entry of the list, with its mark and its line. */
const Row = forwardRef<HTMLLIElement, RowProps>(function Row(
  { status, progress, row, children, ...props },
  ref,
) {
  const { density } = useList("ProcessStep");
  return usePart(
    "li",
    "process-step",
    cn(lineClasses, gapClasses[density]),
    {
      ...props,
      children: (
        <>
          <Mark status={status} progress={progress} />
          {children}
        </>
      ),
    },
    ref as ForwardedRef<HTMLElement>,
    {
      "data-status": status,
      "data-glowyx-process-step": row,
      "aria-current": status === "running" ? "step" : undefined,
    },
  );
});

export interface ProcessStepOwnProps {
  /**
   * Where it is. After a step that failed or was stopped, a `pending` one is drawn as `skipped`. A word
   * that isn't known counts as pending. Default `"pending"`.
   */
  status?: ProcessStepStatus | undefined;
  /** How far a running step has got, from 0 to 100. Without it, or with `null`, the ring turns. */
  progress?: number | null | undefined;
  /** Whether its ProcessStepContent is open, when you decide that. */
  open?: boolean | undefined;
  /**
   * Whether it is open from the start. Without it, it opens by itself while it runs, waits for somebody
   * or has failed, until somebody opens or closes it.
   */
  defaultOpen?: boolean | undefined;
  /** Called when somebody opens or closes it, but not when it does so by itself. */
  onOpenChange?: CollapsibleProps["onOpenChange"] | undefined;
}

export type ProcessStepProps = ProcessStepOwnProps & PartProps<"li">;

/** Open by itself: what goes on, and what somebody has to see. */
const opensItself = (status: ProcessStepStatus) =>
  status === "running" || status === "waiting" || status === "error";

/** One step: a ProcessStepTitle, and what else there is to say. */
export const ProcessStep = forwardRef<HTMLLIElement, ProcessStepProps>(function ProcessStep(
  { status: given, progress, open, defaultOpen, onOpenChange, children, ...props },
  ref,
) {
  const { row } = useList("ProcessStep");
  const isEnded = useContext(EndedContext);
  const own = toStatus(given);
  const status = isEnded && own === "pending" ? "skipped" : own;

  const [choice, setChoice] = useState(defaultOpen);
  const [last, setLast] = useState(status);
  if (last !== status) {
    setLast(status);
    // A failure is news. Whoever closed the log before didn't know of it.
    if (status === "error") setChoice(undefined);
  }
  const hasContent = flat(children).some(({ node }) => isPart(node, ProcessStepContent));

  return (
    <StepContext.Provider value={{ status, progress, hasContent }}>
      <Row {...props} ref={ref} status={status} progress={progress} row={row}>
        <Collapsible
          data-slot="process-step-body"
          data-glowyx-process-body={row}
          className="flex min-w-0 flex-wrap items-start gap-x-3"
          open={open ?? choice ?? opensItself(status)}
          onOpenChange={(next, details) => {
            onOpenChange?.(next, details);
            if (!details.isCanceled) setChoice(next);
          }}
        >
          {children}
        </Collapsible>
      </Row>
    </StepContext.Provider>
  );
});

const titleClasses =
  "relative min-w-0 flex-[1_1_8rem] text-start font-medium [line-height:inherit] wrap-anywhere [[data-status=pending]>*>&]:font-normal [[data-status=skipped]>*>&]:font-normal [[data-status=pending]>*>&]:text-muted-foreground [[data-status=skipped]>*>&]:text-muted-foreground";

const foldableClasses =
  "group/fold flex cursor-(--glowyx-cursor-action,pointer) items-start gap-1.5 rounded-sm focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring focus-visible:ring-offset-[length:var(--glowyx-ring-offset,2px)] focus-visible:ring-offset-background";

function Chevron() {
  return (
    <ChevronDownIcon
      aria-hidden="true"
      data-slot="process-step-chevron"
      className="h-[1lh] w-4 shrink-0 text-muted-foreground transition-transform duration-150 group-hover/fold:text-foreground group-aria-expanded/fold:rotate-180 motion-reduce:transition-none forced-colors:text-current"
    />
  );
}

export type ProcessStepTitleProps = Omit<PartProps<"div">, "render">;

/** What the step does. With a ProcessStepContent beside it, it is the button that opens that. */
export const ProcessStepTitle = forwardRef<HTMLElement, ProcessStepTitleProps>(
  function ProcessStepTitle({ children, ...props }, ref) {
    const { words, locale, row } = useList("ProcessStepTitle");
    const step = useContext(StepContext);
    if (!step) throw new Error("Glowyx UI: ProcessStepTitle must be inside a ProcessStep.");
    const { status, progress, hasContent } = step;
    const word =
      status === "running" && progress != null
        ? words.progress(
            new Intl.NumberFormat(locale, { style: "percent" }).format(
              Math.floor(Math.min(100, Math.max(0, progress))) / 100,
            ),
          )
        : words.status[status];
    return usePart(
      "div",
      "process-step-title",
      cn(titleClasses, hasContent && foldableClasses),
      {
        ...props,
        ...(hasContent && { render: <CollapsibleTrigger /> }),
        children: (
          <>
            <span className="min-w-0" data-slot="process-step-name">
              {children}
              <span className="sr-only" data-slot="process-step-status" suppressHydrationWarning>
                {`, ${word}`}
              </span>
            </span>
            {hasContent && <Chevron />}
          </>
        ),
      },
      ref,
      { "data-glowyx-process-title": row },
    );
  },
);

export interface ProcessStepMetaOwnProps {
  /** When the step began. It then writes how long it has taken, second by second while the step runs. */
  startedAt?: InstantLike | null | undefined;
  /** When it ended. Pass it as soon as you know it: a page that is opened later can't tell. */
  endedAt?: InstantLike | null | undefined;
  /** What to write instead of the duration: a time, a size, a name. */
  children?: ReactNode | undefined;
}

export type ProcessStepMetaProps = ProcessStepMetaOwnProps & PartProps<"span">;

/** A small text at the end of the row, such as how long the step took. */
export const ProcessStepMeta = forwardRef<HTMLSpanElement, ProcessStepMetaProps>(
  function ProcessStepMeta({ startedAt, endedAt, children, ...props }, ref) {
    const { locale } = useList("ProcessStepMeta");
    const status = useContext(StepContext)?.status;
    const passed = useElapsed(startedAt, {
      endedAt,
      running: status === "running" || status === "waiting",
    });
    const seconds = passed === null ? null : Math.floor(passed / 1000);
    return usePart(
      "span",
      "process-step-meta",
      "relative shrink-0 text-muted-foreground tabular-nums",
      {
        ...props,
        children:
          children ??
          (seconds !== null && (
            <>
              <span aria-hidden="true">{formatDuration(seconds, { style: "narrow", locale })}</span>
              <span data-slot="process-step-duration" className="sr-only">
                {formatDuration(seconds, { locale })}
              </span>
            </>
          )),
      },
      ref as ForwardedRef<HTMLElement>,
    );
  },
);

export type ProcessStepContentProps = CollapsibleContentProps;

/** More about the step: a log, an error with a button to try again, other ProcessSteps. */
export const ProcessStepContent = forwardRef<HTMLDivElement, ProcessStepContentProps>(
  function ProcessStepContent({ className, children, ...props }, ref) {
    return (
      <CollapsibleContent
        ref={ref}
        data-slot="process-step-content"
        className={mergeClassName("min-w-0 basis-full", className)}
        {...props}
      >
        <div data-slot="process-step-inside" className="pt-2 pb-1">
          {children}
        </div>
      </CollapsibleContent>
    );
  },
);

export type ProcessStepsSummaryProps = PartProps<"div">;

/** How far it is, in one line: `"Step 3 of 6: Build the site"`. Straight in ProcessSteps. */
export const ProcessStepsSummary = forwardRef<HTMLDivElement, ProcessStepsSummaryProps>(
  function ProcessStepsSummary({ children, ...props }, ref) {
    const { words, place } = useList("ProcessStepsSummary");
    return usePart(
      "div",
      "process-steps-summary",
      "min-w-0 font-medium text-sm wrap-anywhere",
      { ...props, children: children ?? words.summary(place) },
      ref as ForwardedRef<HTMLElement>,
      { "data-status": place.status },
    );
  },
);
