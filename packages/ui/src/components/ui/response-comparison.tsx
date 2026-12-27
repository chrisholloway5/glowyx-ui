"use client";

import { Radio as BaseRadio } from "@base-ui/react/radio";
import { RadioGroup as BaseRadioGroup } from "@base-ui/react/radio-group";
import { cn } from "cn";
import { CheckIcon } from "lucide-react";
import {
  Children,
  createContext,
  Fragment,
  forwardRef,
  isValidElement,
  type KeyboardEvent,
  type ReactElement,
  type ReactNode,
  useContext,
  useEffect,
  useId,
  useRef,
  useState,
} from "react";
import { useAnnounce } from "../../hooks/use-announce.js";
import { useControllableState } from "../../hooks/use-controllable-state.js";
import { useIsomorphicLayoutEffect } from "../../hooks/use-isomorphic-layout-effect.js";
import { useMergedRefs } from "../../hooks/use-merged-refs.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { buttonVariants } from "../../lib/button-variants.js";
import { observeSize } from "../../lib/observe-size.js";
import {
  isActive,
  type RunStatus,
  runStatusIconClasses,
  runStatusIcons,
  runStatusLabels,
  toRunStatus,
} from "../../lib/run-status.js";
import { typeOf } from "../../lib/unwrap-element.js";
import { Button } from "./button.js";
import { ScrollBox } from "./scroll-box.js";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "./tabs.js";

/** What everything else knows of an answer. */
interface Answer {
  value: string;
  label: string;
  status: RunStatus;
}

export interface ResponseComparisonLabels {
  /** The name of all answers together. Default `"Answers"`. */
  answers: string;
  /** What an answer is called while the comparison is blind. Default `"Answer A"`. */
  answer: (letter: string) => string;
  /** The question over the buttons. Default `"Which answer is better?"`, or "best" from three on. */
  question: (count: number) => string;
  /** The button for an answer. Default `"Nova 3 is better"`, or "best" from three on. */
  choose: (name: string, count: number) => string;
  /** Default `"About the same"`. */
  same: string;
  /** Default `"Neither is good"`, or "None is good" from three on. */
  neither: (count: number) => string;
  /** Why nothing can be chosen yet. Default `"You can choose when all of them are finished."` */
  waiting: string;
  /** Read out when it can be. Default `"All answers are finished. You can choose now."` */
  ready: string;
  /** Read out after a blind choice. Default `"Answer A is Nova 3. Answer B is Atlas Mini."` */
  revealed: (answers: readonly { letter: string; label: string }[]) => string;
  /** Beside the tick of the chosen one, for screen readers. Default `"Chosen"`. */
  chosen: string;
  /** Brings the others back after `collapseAfterChoice`. Default `"Show all answers"`. */
  showAll: string;
}

const defaultLabels: ResponseComparisonLabels = {
  answers: "Answers",
  answer: (letter) => `Answer ${letter}`.trim(),
  question: (count) => `Which answer is ${count > 2 ? "best" : "better"}?`,
  choose: (name, count) => `${name} is ${count > 2 ? "best" : "better"}`,
  same: "About the same",
  neither: (count) => `${count > 2 ? "None" : "Neither"} is good`,
  waiting: "You can choose when all of them are finished.",
  ready: "All answers are finished. You can choose now.",
  revealed: (answers) =>
    answers.map(({ letter, label }) => `Answer ${letter} is ${label}.`).join(" "),
  chosen: "Chosen",
  showAll: "Show all answers",
};

interface Comparison {
  answers: readonly Answer[];
  value: string | null;
  choose: (value: string, details: BaseRadioGroup.ChangeEventDetails) => void;
  /** Whether the answers have letters. They keep them after the names came. */
  blind: boolean;
  /** Whether names and figures are held back. */
  hidden: boolean;
  tabbed: boolean;
  /** The answer that is alone in sight: the open tab's, or the chosen one after a choice. */
  only: string | null;
  size: "sm" | "md";
  disabled: boolean;
  waiting: boolean;
  headingLevel: 2 | 3 | 4 | 5 | 6;
  words: ResponseComparisonLabels;
  statusWords: Readonly<Record<RunStatus, string>>;
  register: (id: string, answer: Answer, element: HTMLElement | null) => () => void;
  scrolled: (body: HTMLElement) => void;
}

const ComparisonContext = createContext<Comparison | null>(null);

function useComparison(part: string): Comparison {
  const comparison = useContext(ComparisonContext);
  if (!comparison) throw new Error(`Glowyx UI: ${part} belongs in a ResponseComparison.`);
  return comparison;
}

const letterOf = (index: number) => (index < 0 ? "" : String.fromCharCode(65 + index));

const letterClasses =
  "inline-flex size-6 shrink-0 items-center justify-center rounded-full border border-input font-medium text-xs";

/** Its icon and its word. What is done says so to screen readers alone, as everyone else sees it. */
function Status({ status, quiet = false }: { status: RunStatus; quiet?: boolean }) {
  const { statusWords } = useComparison("ResponseComparisonItem");
  const Icon = runStatusIcons[status];
  const word = statusWords[status];
  if (status === "done") {
    return quiet ? null : (
      <span data-slot="response-comparison-status" className="sr-only">
        {word}
      </span>
    );
  }
  return (
    <span
      data-slot="response-comparison-status"
      className="inline-flex shrink-0 items-center gap-1.5 text-muted-foreground"
    >
      <Icon
        aria-hidden="true"
        data-slot="response-comparison-status-icon"
        className={cn("size-3.5", runStatusIconClasses[status])}
      />
      <span data-slot="response-comparison-status-word" className={quiet ? "sr-only" : undefined}>
        {word}
      </span>
    </span>
  );
}

function Tick() {
  const { words } = useComparison("ResponseComparisonItem");
  return (
    <span
      data-slot="response-comparison-tick"
      className="inline-flex size-4 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground forced-colors:bg-[Highlight] forced-colors:text-[HighlightText] forced-colors:forced-color-adjust-none"
    >
      <CheckIcon aria-hidden="true" data-slot="response-comparison-tick-icon" className="size-3" />
      <span data-slot="response-comparison-chosen" className="sr-only">
        {words.chosen}
      </span>
    </span>
  );
}

/**
 * In columns each answer can be used, while Base UI shuts all panels but the open one. A hidden one is
 * out of reach by itself. An object, as the types of React 18 don't know the attribute.
 */
const neverInert = { inert: undefined } as object;

export interface ResponseComparisonItemOwnProps {
  /** What `onValueChange` says when this one is chosen. It isn't in the page while names are hidden. */
  value: string;
  /** Whose answer it is, such as the name of the model. */
  label: string;
  /** Stands before the name, as a rule a `ModelMark`. */
  mark?: ReactNode | undefined;
  /** Where the answer is. Choosing waits for all of them. Default `"done"`. */
  status?: RunStatus | undefined;
  /** Figures at the end of the header, such as the time and the tokens. */
  meta?: ReactNode | undefined;
}

export type ResponseComparisonItemProps = ResponseComparisonItemOwnProps & PartProps<"div">;

/** One of the answers: a header with whose it is, and the answer, which scrolls by itself. */
export const ResponseComparisonItem = forwardRef<HTMLElement, ResponseComparisonItemProps>(
  function ResponseComparisonItem(
    { value, label, mark, status: asked = "done", meta, className, children, ...props },
    forwardedRef,
  ) {
    const comparison = useComparison("ResponseComparisonItem");
    const { answers, blind, hidden, tabbed, only, size, words, register, scrolled } = comparison;
    const status = toRunStatus(asked);
    const id = useId();
    const root = useRef<HTMLDivElement>(null);
    const ref = useMergedRefs<HTMLElement>(root, forwardedRef);

    useIsomorphicLayoutEffect(
      () => register(id, { value, label, status }, root.current),
      [register, id, value, label, status],
    );

    const index = answers.findIndex((answer) => answer.value === value);
    const letter = letterOf(index);
    const name = hidden ? words.answer(letter) : label;
    const isChosen = comparison.value === value;
    const isPassed = !isChosen && answers.some((answer) => answer.value === comparison.value);
    const isShown = only === null || only === value;
    const isPanel = tabbed && isShown;
    // The tab above says the name already, so there the header holds the rest, and a mark alone is no rest.
    const isBare = isPanel && status === "done" && (hidden || !(blind || meta));
    const Heading = `h${comparison.headingLevel}` as const;
    const pad = size === "sm" ? "px-3" : "px-4";

    return (
      // A panel in both layouts, so that an answer that is still coming isn't built anew when the
      // window gets narrower. In columns it is a region instead.
      <TabsContent
        {...props}
        ref={ref}
        value={value}
        keepMounted
        data-slot="response-comparison-item"
        data-chosen={isChosen ? "" : undefined}
        data-status={status}
        hidden={!isShown}
        {...neverInert}
        role={isPanel ? "tabpanel" : "region"}
        // The answer itself is the stop, when there is more of it than fits.
        tabIndex={undefined}
        {...(!isPanel && { "aria-labelledby": id })}
        className={cn(
          "group/answer relative min-h-0 min-w-0 flex-col rounded-none text-foreground transition-colors duration-150 motion-reduce:transition-none",
          isShown && "flex",
          "border-border not-first:border-s",
          // Not see-through: grey words would be too faint to read. The text takes the quiet colour.
          isPassed &&
            "not-hover:not-focus-within:[--foreground:var(--muted-foreground)] forced-colors:[--foreground:initial]",
          // Drawn over the column, so that nothing in it moves.
          isChosen && [
            "after:pointer-events-none after:absolute after:inset-0 after:z-1 after:border-2 after:border-primary forced-colors:after:border-[Highlight]",
            // Where the corners of the whole are round, so is the line in them.
            !tabbed &&
              (only || index === 0) &&
              "after:rounded-ss-[calc(var(--glowyx-response-comparison-radius,var(--radius))-1px)]",
            !tabbed &&
              (only || index === answers.length - 1) &&
              "after:rounded-se-[calc(var(--glowyx-response-comparison-radius,var(--radius))-1px)]",
          ],
          className,
        )}
      >
        <div
          data-slot="response-comparison-header"
          className={
            isBare
              ? "sr-only"
              : cn(
                  "flex shrink-0 flex-wrap items-center gap-x-3 gap-y-1 border-border border-b bg-card py-2.5 text-card-foreground",
                  pad,
                  size === "sm" ? "text-[0.8125rem]" : "text-sm",
                )
          }
        >
          <div
            data-slot="response-comparison-title"
            className="flex min-w-0 max-w-full items-center gap-2"
          >
            {blind && !(isPanel && hidden) && (
              <span
                data-slot="response-comparison-letter"
                aria-hidden="true"
                className={letterClasses}
              >
                {letter}
              </span>
            )}
            {!hidden && mark}
            <Heading
              id={id}
              data-slot="response-comparison-name"
              className={
                isPanel ? "sr-only" : "m-0 min-w-0 wrap-anywhere font-medium text-[1em]/[1.5]"
              }
            >
              {name}
            </Heading>
            {isChosen && !isPanel && <Tick />}
          </div>
          <div
            data-slot="response-comparison-meta"
            className="ms-auto flex flex-wrap items-center gap-x-3 text-muted-foreground text-xs tabular-nums empty:hidden"
          >
            {!hidden && meta}
            <Status status={status} />
          </div>
        </div>
        <ScrollBox
          axis="y"
          label={name}
          data-slot="response-comparison-body"
          onScroll={(event) => {
            if (event.target === event.currentTarget) scrolled(event.currentTarget as HTMLElement);
          }}
          className={cn(
            "min-h-0 flex-auto py-4 wrap-break-word",
            pad,
            size === "sm" ? "text-sm/[1.6]" : "text-[0.9375rem]/[1.6]",
          )}
        >
          {children}
        </ScrollBox>
      </TabsContent>
    );
  },
);

export interface ResponseComparisonOption {
  /** An answer's `value`, or a word of your own, such as `"same"`. */
  value: string;
  label: string;
  disabled?: boolean | undefined;
}

export interface ResponseComparisonChoiceOwnProps {
  /**
   * What can be chosen. By default one for each answer, then `"same"` and `"neither"`. An answer that
   * failed can't be chosen.
   */
  options?: readonly ResponseComparisonOption[] | undefined;
}

export type ResponseComparisonChoiceProps = ResponseComparisonChoiceOwnProps &
  Omit<PartProps<"div">, "children">;

/** The question and its buttons, for the `choice` of a ResponseComparison. */
export const ResponseComparisonChoice = forwardRef<HTMLElement, ResponseComparisonChoiceProps>(
  function ResponseComparisonChoice({ options: own, ...props }, ref) {
    const comparison = useComparison("ResponseComparisonChoice");
    const { answers, hidden, value, choose, size, disabled, waiting, words } = comparison;
    const id = useId();
    const count = answers.length;
    const options: readonly ResponseComparisonOption[] = own ?? [
      ...answers.map((answer, index) => ({
        value: answer.value,
        label: words.choose(hidden ? letterOf(index) : answer.label, count),
      })),
      { value: "same", label: words.same },
      { value: "neither", label: words.neither(count) },
    ];
    const failed = (option: string) =>
      answers.some((answer) => answer.value === option && answer.status === "error");
    const at = options.findIndex((option) => option.value === value);

    return usePart(
      "div",
      "response-comparison-choice",
      "flex flex-col items-center gap-2.5",
      {
        ...props,
        children: (
          <>
            <p
              data-slot="response-comparison-question"
              className={cn(
                "m-0 text-balance text-center",
                size === "sm" ? "text-[0.8125rem]" : "text-sm",
              )}
            >
              <span id={id} data-slot="response-comparison-question-text" className="font-medium">
                {words.question(count)}
              </span>
              {waiting && (
                <span
                  id={`${id}-why`}
                  data-slot="response-comparison-reason"
                  className="text-muted-foreground"
                >
                  {" "}
                  {words.waiting}
                </span>
              )}
            </p>
            <BaseRadioGroup
              data-slot="response-comparison-options"
              aria-labelledby={id}
              aria-describedby={waiting ? `${id}-why` : undefined}
              disabled={disabled || waiting}
              // By number, as the radio buttons write their values into the page.
              value={at < 0 ? null : String(at)}
              onValueChange={(next: unknown, details) => {
                const option = options[Number(next)];
                if (option) choose(option.value, details);
              }}
              // An arrow would choose what it reaches. In a blind comparison it would give the names
              // away before somebody has got to the button they want.
              onKeyDownCapture={(event) => event.preventBaseUIHandler()}
              className="flex max-w-full flex-wrap justify-center gap-2"
            >
              {options.map((option, index) => (
                <BaseRadio.Root
                  // biome-ignore lint/suspicious/noArrayIndexKey: the value of a button is its number
                  key={index}
                  value={String(index)}
                  disabled={option.disabled || failed(option.value)}
                  data-slot="response-comparison-option"
                  onKeyDown={(event: KeyboardEvent<HTMLElement>) => {
                    if (event.key === "Enter" && !event.repeat) event.currentTarget.click();
                  }}
                  className={cn(
                    buttonVariants({ variant: "outline", size }),
                    "relative h-auto min-w-0 max-w-full whitespace-normal wrap-anywhere py-1.5 text-center",
                    size === "sm" ? "min-h-8" : "min-h-10",
                    "data-checked:border-primary data-checked:bg-[color-mix(in_oklab,var(--primary)_8%,var(--background))] data-checked:inset-ring data-checked:inset-ring-primary",
                    "forced-colors:data-checked:border-[Highlight]",
                    // What was chosen stays as plain as it was when nothing can be changed any more.
                    "data-checked:data-disabled:not-aria-busy:opacity-100",
                  )}
                >
                  {option.label}
                  <BaseRadio.Indicator
                    data-slot="response-comparison-option-tick"
                    className="absolute -end-1 -top-1 inline-flex size-4 items-center justify-center rounded-full bg-primary text-primary-foreground forced-colors:bg-[Highlight] forced-colors:text-[HighlightText] forced-colors:forced-color-adjust-none"
                  >
                    <CheckIcon
                      aria-hidden="true"
                      data-slot="response-comparison-tick-icon"
                      className="size-3"
                    />
                  </BaseRadio.Indicator>
                </BaseRadio.Root>
              ))}
            </BaseRadioGroup>
          </>
        ),
      },
      ref,
    );
  },
);

export interface ResponseComparisonOwnProps {
  /** What is chosen: an answer's `value`, `"same"`, `"neither"`, or null while nothing is. */
  value?: string | null | undefined;
  /** Default `null`. */
  defaultValue?: string | null | undefined;
  /** Called with what was chosen. */
  onValueChange?: ((value: string, details: BaseRadioGroup.ChangeEventDetails) => void) | undefined;
  /**
   * Calls the answers A and B until there is a choice, and leaves out names, marks and figures. Mixing
   * which one stands first is your part. Default `false`.
   */
  blind?: boolean | undefined;
  /** Scrolls the columns together, each by its share, as their lengths differ. Default `false`. */
  syncScroll?: boolean | undefined;
  /** `"auto"` has tabs where the columns would be under 20rem wide. Default `"auto"`. */
  layout?: "columns" | "tabs" | "auto" | undefined;
  /** Default `"md"`. */
  size?: "sm" | "md" | undefined;
  /** Keeps the choice as it is, such as once it is saved. Default `false`. */
  disabled?: boolean | undefined;
  /** Leaves only the chosen answer in sight, with a button for the others. Default `false`. */
  collapseAfterChoice?: boolean | undefined;
  /** The question at the foot. Default `<ResponseComparisonChoice />`. `null` has none. */
  choice?: ReactNode | undefined;
  /** The level of the names' headings. Default `3`. */
  headingLevel?: 2 | 3 | 4 | 5 | 6 | undefined;
  /** Your own words. Those you leave out stay in English. */
  labels?: Partial<ResponseComparisonLabels> | undefined;
  /** Your own words for the states. */
  statusLabels?: { readonly [Status in RunStatus]?: string | undefined } | undefined;
}

export type ResponseComparisonProps = ResponseComparisonOwnProps &
  Omit<PartProps<"div">, "defaultValue" | "onChange">;

/** The answers that stand right in it, so that a server knows them. The others report themselves. */
function answersIn(children: ReactNode): Answer[] {
  return Children.toArray(children).flatMap((child) => {
    if (!isValidElement(child)) return [];
    const { props } = child as ReactElement<ResponseComparisonItemProps>;
    const type = typeOf(child);
    if (type === Fragment) return answersIn(props.children);
    if (type !== ResponseComparisonItem) return [];
    return [
      { value: props.value, label: props.label, status: toRunStatus(props.status ?? "done") },
    ];
  });
}

const sameAnswers = (a: readonly Answer[], b: readonly Answer[]) =>
  a.length === b.length &&
  a.every((one, index) => {
    const other = b[index];
    return one.value === other?.value && one.label === other.label && one.status === other.status;
  });

/** Under this an answer is no longer good to read beside another, in rem. */
const NARROW = 20;

/**
 * Two or more answers to one prompt, to read together and choose the better. Its children are the
 * answers. It is no higher than most of the window: `max-h-*` in className changes that.
 */
export const ResponseComparison = forwardRef<HTMLElement, ResponseComparisonProps>(
  function ResponseComparison(
    {
      value: valueProp,
      defaultValue = null,
      onValueChange,
      blind = false,
      syncScroll = false,
      layout = "auto",
      size = "md",
      disabled = false,
      collapseAfterChoice = false,
      choice = <ResponseComparisonChoice />,
      headingLevel = 3,
      labels,
      statusLabels,
      children,
      ...props
    },
    forwardedRef,
  ) {
    const words = { ...defaultLabels, ...labels };
    const [value, setValue] = useControllableState<string | null>({
      value: valueProp,
      defaultValue,
    });
    const [answers, setAnswers] = useState<readonly Answer[]>(() => answersIn(children));
    const [narrow, setNarrow] = useState(false);
    const [tab, setTab] = useState<string | null>(null);
    const [showsAll, setShowsAll] = useState(false);
    const { announce, region } = useAnnounce();

    const root = useRef<HTMLElement>(null);
    const ref = useMergedRefs<HTMLElement>(root, forwardedRef);
    const foot = useRef<HTMLDivElement>(null);
    const footHasFocus = useRef(false);
    const known = useRef(new Map<string, { answer: Answer; element: HTMLElement | null }>());
    /** How far down each answer is. A hidden one forgets it. */
    const places = useRef(new Map<Element, number>());

    const count = answers.length;
    const has = (one: string | null) => one !== null && answers.some((a) => a.value === one);
    const hidden = blind && value === null;
    const waiting = answers.some((answer) => isActive(answer.status));
    const tabbed = layout === "tabs" || (layout === "auto" && narrow);
    const alone = collapseAfterChoice && !showsAll && has(value) ? value : null;
    const chosen = has(value) ? value : null;
    const open = (has(tab) ? tab : (chosen ?? answers[0]?.value)) ?? null;
    const only = alone ?? (tabbed ? open : null);

    const [register] = useState(() => (id: string, answer: Answer, element: HTMLElement | null) => {
      const update = () => {
        const all = [...known.current.values()].sort((a, b) =>
          a.element && b.element
            ? a.element.compareDocumentPosition(b.element) & Node.DOCUMENT_POSITION_FOLLOWING
              ? -1
              : 1
            : 0,
        );
        const next = all.map((one) => one.answer);
        setAnswers((last) => (sameAnswers(last, next) ? last : next));
      };
      known.current.set(id, { answer, element });
      update();
      return () => {
        known.current.delete(id);
        update();
      };
    });

    useIsomorphicLayoutEffect(() => {
      const element = root.current;
      if (!element || layout !== "auto") return;
      const measure = (width: number) => {
        // It has no width while it is hidden, and that says nothing.
        if (width === 0) return;
        const rem = Number.parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
        setNarrow(width < count * NARROW * rem);
      };
      // Now, before the first paint, and at every change.
      measure(element.getBoundingClientRect().width);
      return observeSize(element, (entry) => measure(entry.width));
    }, [layout, count]);

    const bodies = () =>
      [...known.current.values()].flatMap(({ element }) => {
        const body = element?.querySelector("[data-slot=response-comparison-body]");
        return body && body.clientHeight > 0 ? [body] : [];
      });

    // Each time another answer comes into sight.
    useIsomorphicLayoutEffect(() => {
      for (const body of bodies()) {
        const place = places.current.get(body);
        if (place !== undefined && body.scrollTop !== place) body.scrollTop = place;
      }
    }, [only]);

    const scrolled = (body: HTMLElement) => {
      const top = body.scrollTop;
      // Where it was: we have just moved it there ourselves, or its text got longer.
      if (body.clientHeight === 0 || (places.current.get(body) ?? 0) === top) return;
      places.current.set(body, top);
      if (!syncScroll || only !== null) return;
      const share = top / (body.scrollHeight - body.clientHeight);
      for (const other of bodies()) {
        const room = other.scrollHeight - other.clientHeight;
        if (other === body || room <= 0) continue;
        other.scrollTop = share * room;
        places.current.set(other, other.scrollTop);
      }
    };

    const choose: Comparison["choose"] = (next, details) => {
      onValueChange?.(next, details);
      if (details.isCanceled) return;
      setShowsAll(false);
      setValue(next);
    };

    // The button that was pressed goes with its row. What takes its place gets the focus.
    useIsomorphicLayoutEffect(() => {
      const row = foot.current;
      if (!row || !footHasFocus.current || row.contains(document.activeElement)) return;
      row.querySelector<HTMLElement>("[role=radio][aria-checked=true], button")?.focus();
    }, [alone]);

    const wasHidden = useRef(hidden);
    const wasWaiting = useRef(waiting);
    useEffect(() => {
      if (wasHidden.current && !hidden) {
        announce(
          words.revealed(answers.map(({ label }, index) => ({ letter: letterOf(index), label }))),
        );
      } else if (wasWaiting.current && !waiting && value === null && !disabled && choice) {
        announce(words.ready);
      }
      wasHidden.current = hidden;
      wasWaiting.current = waiting;
    });

    const showsFoot =
      alone !== null || (choice !== null && choice !== undefined && choice !== false);

    const element = usePart(
      "div",
      "response-comparison",
      cn(
        // Its own scrolling is only for a window so low that even the question doesn't fit.
        "relative flex max-h-[min(40rem,85dvh)] w-full min-w-0 flex-col overflow-y-auto rounded-(--glowyx-response-comparison-radius,--theme(--radius-lg)) border border-border bg-background text-foreground",
        "print:max-h-none",
      ),
      {
        ...props,
        children: (
          <>
            <Tabs
              value={open}
              onValueChange={(next: unknown) => setTab(String(next))}
              data-slot="response-comparison-answers"
              className="min-h-28 flex-auto gap-0"
            >
              {tabbed && alone === null && count > 0 && (
                <div
                  data-slot="response-comparison-tabs"
                  className="flex shrink-0 border-border border-b p-2"
                >
                  <TabsList aria-label={words.answers}>
                    {answers.map((answer, index) => (
                      <TabsTrigger key={answer.value} value={answer.value}>
                        {hidden ? words.answer(letterOf(index)) : answer.label}
                        <Status status={answer.status} quiet />
                        {answer.value === value && <Tick />}
                      </TabsTrigger>
                    ))}
                  </TabsList>
                </div>
              )}
              <ScrollBox
                axis="x"
                label={words.answers}
                data-slot="response-comparison-columns"
                className={cn(
                  "grid min-h-0 flex-auto grid-rows-[minmax(0,1fr)]",
                  only === null
                    ? "auto-cols-[minmax(min(17rem,100%),1fr)] grid-flow-col"
                    : "grid-cols-1",
                )}
              >
                {children}
              </ScrollBox>
            </Tabs>
            {showsFoot && (
              // biome-ignore lint/a11y/noStaticElementInteractions: it only notes where the focus is
              <div
                ref={foot}
                data-slot="response-comparison-foot"
                className={cn(
                  "shrink-0 border-border border-t bg-card text-card-foreground",
                  size === "sm" ? "p-3" : "p-4",
                )}
                onFocus={() => {
                  footHasFocus.current = true;
                }}
                onBlur={() => {
                  footHasFocus.current = false;
                }}
              >
                {alone === null ? (
                  choice
                ) : (
                  <Button
                    variant="outline"
                    size={size}
                    className="mx-auto flex"
                    onClick={() => setShowsAll(true)}
                  >
                    {words.showAll}
                  </Button>
                )}
              </div>
            )}
            {region}
          </>
        ),
      },
      ref,
      { "data-layout": tabbed ? "tabs" : "columns" },
    );

    return (
      <ComparisonContext.Provider
        value={{
          answers,
          value,
          choose,
          blind,
          hidden,
          tabbed: tabbed && alone === null,
          only,
          size,
          disabled,
          waiting,
          headingLevel,
          words,
          statusWords: { ...runStatusLabels, ...statusLabels } as Record<RunStatus, string>,
          register,
          scrolled,
        }}
      >
        {element}
      </ComparisonContext.Provider>
    );
  },
);
