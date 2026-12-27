"use client";

import { cn } from "cn";
import { CheckIcon } from "lucide-react";
import {
  type CSSProperties,
  createContext,
  type FocusEvent,
  type ForwardedRef,
  forwardRef,
  type ReactNode,
  type RefObject,
  useContext,
  useId,
  useRef,
  useState,
} from "react";
import { useAnnounce } from "../../hooks/use-announce.js";
import { useAsyncAction } from "../../hooks/use-async-action.js";
import { useControllableState } from "../../hooks/use-controllable-state.js";
import { useDeadline } from "../../hooks/use-deadline.js";
import { useFormatLocale } from "../../hooks/use-format-locale.js";
import { useIsomorphicLayoutEffect } from "../../hooks/use-isomorphic-layout-effect.js";
import { useMergedRefs } from "../../hooks/use-merged-refs.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { cardClasses } from "../../lib/card-classes.js";
import { choiceClasses } from "../../lib/choice-styles.js";
import { Button } from "./button.js";
import { Checkbox, CheckboxGroup } from "./checkbox.js";
import { Input } from "./input.js";
import { RadioGroup, RadioGroupItem } from "./radio-group.js";
import { RelativeTime } from "./relative-time.js";

export interface PollChoice {
  /** Names the answer for `value` and `onVote`. */
  id: string;
  /** The answer in words. */
  label: string;
  /** How many chose it, the reader's own vote among them once it is in `value`. */
  votes?: number | undefined;
  /** A small picture or an icon before the words. */
  media?: ReactNode | undefined;
}

/** What is known of an answer once the results show. */
export interface PollResult {
  label: string;
  /** Its share, written out: `"41%"`. */
  share: string;
  votes: number;
  /** Whether the reader chose it. */
  own: boolean;
}

export interface PollLabels {
  vote: string;
  /** The button after a vote that didn't get through, and the message beside it. */
  retry: string;
  failed: string;
  /** The button that brings the choice back. */
  change: string;
  /** Said to screen readers after a vote, with the answers chosen. */
  voted: (answers: string) => string;
  /** What a screen reader hears after an answer, once the results show. */
  result: (result: PollResult) => string;
  /** What it hears after the reader's own answer while the results are kept back. */
  own: string;
  /** How many took part. `written` is the number as the reader writes it. */
  people: (count: number, written: string) => string;
  /** The same for a poll with several answers that doesn't know its people. */
  votes: (count: number, written: string) => string;
  empty: string;
  closes: (time: ReactNode) => ReactNode;
  closed: string;
  /** Stands there after a vote while the results are kept back. */
  waiting: string;
  /** Above the answers when several may be chosen. `max` is `null` when there is no limit. */
  limit: (max: number | null) => string;
  /** Stands there when no more may be chosen, and says how to choose another. */
  full: (max: number) => string;
  /** Stands there once the results show. */
  several: string;
  /** The field for an answer of one's own, and its button. */
  newOption: string;
  addOption: string;
  /** The message below them when the answer didn't get through. */
  addFailed: string;
}

const englishLabels: PollLabels = {
  vote: "Vote",
  retry: "Try again",
  failed: "Your vote didn't get through.",
  change: "Change my vote",
  voted: (answers) => `Voted for ${answers}`,
  result: ({ share, votes, own }) =>
    `${share}, ${votes} ${votes === 1 ? "vote" : "votes"}${own ? ", your vote" : ""}`,
  own: "your vote",
  people: (count, written) => `${written} ${count === 1 ? "person" : "people"}`,
  votes: (count, written) => `${written} ${count === 1 ? "vote" : "votes"}`,
  empty: "No votes yet",
  closes: (time) => <>Closes {time}</>,
  closed: "Closed",
  waiting: "Results when the poll closes",
  limit: (max) => (max === null ? "Choose as many as you like" : `Choose up to ${max}`),
  full: (max) => `That makes ${max}. Take one back to choose another.`,
  several: "Several answers were possible",
  newOption: "Another answer",
  addOption: "Add",
  addFailed: "Your answer didn't get through.",
};

export interface PollOwnProps {
  /** The answers, in the order they should stand in. Votes never change it. */
  options: readonly PollChoice[];
  /** The question. Or put a `PollQuestion` in the poll. */
  question?: ReactNode | undefined;
  /** The ids of what the reader has voted for. An empty list is no vote yet. */
  value?: readonly string[] | undefined;
  /** The same at the start, when the poll keeps it itself. Default: no vote. */
  defaultValue?: readonly string[] | undefined;
  /** Called with a vote once it has got through. */
  onValueChange?: ((value: readonly string[]) => void) | undefined;
  /**
   * Sends a vote. While its promise runs the button is busy. When it is rejected the choice stays and
   * the reader can try again.
   */
  onVote?: ((ids: readonly string[]) => void | Promise<void>) | undefined;
  /** Lets people choose several answers, or at most so many. Default `false`. */
  multiple?: boolean | number | undefined;
  /** How many people took part. With several answers to choose from, the shares are shares of them. */
  total?: number | undefined;
  /** When the results show. Default `"after-voting"`. */
  results?: "after-voting" | "always" | "after-closing" | undefined;
  /** Nobody can vote any more. Default `false`. */
  closed?: boolean | undefined;
  /** When it closes by itself: an ISO text with its zone, milliseconds or a Date. */
  closesAt?: string | number | Date | undefined;
  /** The time on the server, so that a poll that has run out is closed in its HTML already. */
  now?: string | number | Date | undefined;
  /** Whether a vote can be changed. Default `true`. */
  canChange?: boolean | undefined;
  /** Lets people add an answer. Put it in `options`; a promise keeps the button busy until then. */
  onAddOption?: ((text: string) => void | Promise<void>) | undefined;
  /** Nobody can vote now, for one who has to sign in first. Default `false`. */
  disabled?: boolean | undefined;
  /** Rows of 32 or 40px. Default `"md"`. */
  size?: "sm" | "md" | undefined;
  /** On the page as it is, or on a card. Default `"plain"`. */
  surface?: "plain" | "card" | undefined;
  /** How numbers and times are written. Default: the reader's own language. */
  locale?: Intl.LocalesArgument | undefined;
  /** The words, for a page in another language. */
  labels?: Partial<PollLabels> | undefined;
  /** The parts, to put something among them. Default: the question, the answers and the footer. */
  children?: ReactNode | undefined;
}

export type PollProps = PollOwnProps & Omit<PartProps<"div">, keyof PollOwnProps>;

type Size = "sm" | "md";

interface PollState {
  size: Size;
  labels: PollLabels;
  question: ReactNode;
  questionId: string;
  options: readonly PollChoice[];
  /** What is marked now, and what has been voted for. */
  marked: readonly string[];
  value: readonly string[];
  mark: (ids: readonly string[]) => void;
  multiple: boolean;
  max: number;
  /** Whether the fields are there, and whether the shares are. */
  choosing: boolean;
  shows: boolean;
  /** Whether the bars grow when they appear. They don't when the page opens with them. */
  grows: boolean;
  votes: readonly number[];
  shares: readonly number[];
  count: number;
  countsPeople: boolean;
  knowsVotes: boolean;
  closed: boolean;
  closesAt: number | null;
  now: PollOwnProps["now"];
  locale: Intl.LocalesArgument | undefined;
  disabled: boolean;
  pending: boolean;
  failed: boolean;
  vote: () => void;
  change: (() => void) | undefined;
  onAddOption: PollOwnProps["onAddOption"];
  list: RefObject<HTMLUListElement | null>;
}

const PollContext = createContext<PollState | null>(null);

function usePoll(part: string): PollState {
  const poll = useContext(PollContext);
  if (!poll) throw new Error(`Glowyx UI: ${part} has to be inside a Poll.`);
  return poll;
}

/** Whole per cents that add up to 100: those with the largest remainders are rounded up. */
function wholeShares(votes: readonly number[]): number[] {
  const sum = votes.reduce((all, each) => all + each, 0);
  if (sum === 0) return votes.map(() => 0);
  const exact = votes.map((each) => (each * 100) / sum);
  const whole = exact.map(Math.floor);
  const missing = 100 - whole.reduce((all, each) => all + each, 0);
  const first = exact
    .map((share, index) => ({ index, rest: share - Math.floor(share) }))
    .sort((a, b) => b.rest - a.rest)
    .slice(0, Math.round(missing));
  for (const { index } of first) whole[index] = (whole[index] ?? 0) + 1;
  return whole;
}

const sameIds = (a: readonly string[], b: readonly string[]) =>
  a.length === b.length && a.every((id) => b.includes(id));

/** A question with a few answers, and what others chose. */
export const Poll = forwardRef<HTMLDivElement, PollProps>(function Poll(
  {
    options,
    question,
    value: valueProp,
    defaultValue = [],
    onValueChange,
    onVote,
    multiple: multipleProp = false,
    total,
    results = "after-voting",
    closed: closedProp = false,
    closesAt,
    now,
    canChange = true,
    onAddOption,
    disabled = false,
    size = "md",
    surface = "plain",
    locale,
    labels: ownLabels,
    children,
    ...props
  },
  ref,
) {
  const labels = { ...englishLabels, ...ownLabels };
  const questionId = useId();
  const root = useRef<HTMLElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const { announce, region } = useAnnounce();
  const [value, setValue] = useControllableState<readonly string[]>({
    value: valueProp,
    defaultValue,
    onValueChange,
  });
  /** What is marked but not sent. Null while that is what has been voted for. */
  const [draft, setDraft] = useState<readonly string[] | null>(null);
  const [changing, setChanging] = useState(false);
  const [grows, setGrows] = useState(false);

  const end = closesAt === undefined ? Number.NaN : new Date(closesAt).getTime();
  const deadline = Number.isNaN(end) ? null : end;
  // The hour is only how often it looks: at the end it is on time.
  const { expired, remaining } = useDeadline(deadline, {
    tick: 3_600_000,
    onExpire() {
      // Null until the page is hydrated and 0 where it is drawn later: it had run out before.
      if (!remaining || closedProp) return;
      setGrows(true);
      announce(labels.closed);
    },
  });
  const ranOut = now !== undefined && deadline !== null && new Date(now).getTime() >= deadline;
  const closed = closedProp || expired || ranOut;

  const multiple = multipleProp !== false;
  const max =
    typeof multipleProp === "number" ? Math.max(1, multipleProp) : Number.POSITIVE_INFINITY;
  // One that is gone from the options can't be seen, and so not be taken back.
  const marked = (draft ?? value).filter((id) => options.some((option) => option.id === id));
  const hasVoted = value.length > 0;
  const choosing = !closed && (!hasVoted || changing);
  const shows =
    closed || results === "always" || (results === "after-voting" && hasVoted && !changing);

  // The reader's vote counts at once. It is laid on top of the numbers as they were when it was sent, and
  // taken off when others arrive, which have it in them.
  const numbers = JSON.stringify([options.map(({ id, votes }) => [id, votes]), total]);
  const latest = useRef(numbers);
  useIsomorphicLayoutEffect(() => {
    latest.current = numbers;
  });
  const [own, setOwn] = useState<{
    numbers: string;
    before: readonly string[];
    after: readonly string[];
  } | null>(null);
  const added = own?.numbers === numbers ? own : null;
  const votes = options.map(({ id, votes: known = 0 }) =>
    Math.max(
      0,
      known +
        Number(added?.after.includes(id) ?? false) -
        Number(added?.before.includes(id) ?? false),
    ),
  );
  const sum = votes.reduce((all, each) => all + each, 0);
  const countsPeople = !multiple || total !== undefined;
  const count =
    total === undefined
      ? sum
      : total + Number(added !== null && added.before.length === 0 && added.after.length > 0);
  const shares =
    multiple && total !== undefined
      ? votes.map((each) => (count > 0 ? Math.min(100, Math.round((each * 100) / count)) : 0))
      : wholeShares(votes);

  const namesOf = (ids: readonly string[]) =>
    options
      .filter(({ id }) => ids.includes(id))
      .map(({ label }) => label)
      .join(", ");

  const finish = (ids: readonly string[]) => {
    setDraft(null);
    setChanging(false);
    setGrows(true);
    announce(labels.voted(namesOf(ids)));
  };
  const { run, pending, error, reset } = useAsyncAction<
    void,
    [ids: readonly string[], sent: string]
  >(async (_, ids) => onVote?.(ids), {
    onSuccess(_, ids, sent) {
      // Numbers that arrived with the answer have the vote in them.
      if (latest.current === sent)
        setOwn({ numbers: sent, before: added ? added.before : value, after: ids });
      setValue(ids);
      finish(ids);
    },
  });
  const vote = () => {
    if (marked.length === 0 || pending) return;
    if (sameIds(marked, value)) finish(value);
    else run(marked, numbers);
  };

  /** What has the focus in the poll. React tells of no blur for what it takes away itself. */
  const held = useRef<Element | null>(null);
  // The fields and the buttons go when the results come, and the other way round. Whoever was on one of
  // them goes on at the same place.
  useIsomorphicLayoutEffect(() => {
    if (!held.current || held.current.isConnected) return;
    held.current = null;
    const fields = "[role=radio],[role=checkbox]";
    const place = choosing
      ? (root.current?.querySelector<HTMLElement>(`:is(${fields})[data-checked]`) ??
        root.current?.querySelector<HTMLElement>(fields))
      : list.current;
    place?.focus({ preventScroll: true });
  }, [choosing]);

  const state: PollState = {
    ...{
      size,
      labels,
      question,
      questionId,
      options,
      marked,
      value,
      multiple,
      max,
      choosing,
      shows,
    },
    ...{ grows, votes, shares, count, countsPeople, closed, now, locale, disabled, pending, vote },
    ...{ onAddOption, list },
    closesAt: deadline,
    knowsVotes: total !== undefined || options.some((option) => option.votes !== undefined),
    failed: error !== null && !pending,
    mark(ids) {
      if (error !== null) reset();
      setDraft(ids);
    },
    change:
      hasVoted && !choosing && !closed && canChange && !disabled
        ? () => {
            setChanging(true);
          }
        : undefined,
  };

  return usePart(
    "div",
    "poll",
    cn(
      // Holds the hidden words, which would otherwise escape a box that scrolls.
      "relative min-w-0",
      surface === "card" ? [cardClasses, "gap-3.5 px-5 py-5"] : "flex flex-col gap-3",
    ),
    {
      ...props,
      children: (
        <PollContext.Provider value={state}>
          {children ?? (
            <>
              <PollQuestion />
              <PollOptions />
              <PollFooter />
            </>
          )}
          {region}
        </PollContext.Provider>
      ),
    },
    useMergedRefs<HTMLElement>(root, ref as ForwardedRef<HTMLElement>),
    {
      "data-size": size,
      "data-surface": surface,
      "data-closed": closed ? "" : undefined,
      onFocus(event: FocusEvent) {
        held.current = event.target;
      },
      onBlur() {
        held.current = null;
      },
    },
  );
});

export type PollQuestionProps = PartProps<"div">;

/** The question. A `div` by default; pass `render={<h3 />}` (or any level) to fit the page's outline. */
export const PollQuestion = forwardRef<HTMLDivElement, PollQuestionProps>(
  function PollQuestion(props, ref) {
    const { question, questionId, size } = usePoll("PollQuestion");
    return usePart(
      "div",
      "poll-question",
      cn("wrap-break-word font-semibold leading-snug", size === "sm" ? "text-sm" : "text-base"),
      { children: question, ...props, id: questionId },
      ref as ForwardedRef<HTMLElement>,
    );
  },
);

export type PollOptionsProps = Omit<PartProps<"div">, "aria-labelledby">;

/** The answers: fields to choose from, or a list with the results. Default: a `PollOption` for each. */
export const PollOptions = forwardRef<HTMLDivElement, PollOptionsProps>(function PollOptions(
  { children, ...props },
  ref,
) {
  const poll = usePoll("PollOptions");
  const { choosing, labels, marked, mark, max, multiple, options, questionId, disabled, pending } =
    poll;
  const hintId = useId();
  const rows = children ?? options.map(({ id }) => <PollOption key={id} value={id} />);
  const rowsClasses = "flex min-w-0 flex-col gap-(--glowyx-poll-gap,--spacing(2))";
  const group = {
    "aria-labelledby": questionId,
    "aria-describedby": multiple ? hintId : undefined,
    disabled: disabled || pending,
    className: rowsClasses,
  };
  const full = marked.length >= max;

  return usePart(
    "div",
    "poll-options",
    "flex min-w-0 flex-col gap-2",
    {
      ...props,
      children: (
        <>
          {multiple && (
            <p id={hintId} data-slot="poll-hint" className="text-muted-foreground text-xs/4">
              {!choosing
                ? labels.several
                : full
                  ? labels.full(max)
                  : labels.limit(Number.isFinite(max) ? max : null)}
            </p>
          )}
          {!choosing ? (
            <ul
              ref={poll.list as RefObject<HTMLUListElement>}
              // biome-ignore lint/a11y/noRedundantRoles: Safari takes a list without bullets for none.
              role="list"
              data-slot="poll-results"
              aria-labelledby={questionId}
              // Takes the focus after a vote, but is no stop of the Tab key.
              tabIndex={-1}
              className={cn(
                rowsClasses,
                "rounded-lg outline-ring focus-visible:outline-(length:--glowyx-ring-width,3px) focus-visible:outline-offset-4",
              )}
            >
              {rows}
            </ul>
          ) : multiple ? (
            <CheckboxGroup {...group} value={[...marked]} onValueChange={(ids) => mark(ids)}>
              {rows}
            </CheckboxGroup>
          ) : (
            <RadioGroup<string | null>
              {...group}
              value={marked[0] ?? null}
              onValueChange={(id) => mark(id === null ? [] : [id])}
            >
              {rows}
            </RadioGroup>
          )}
          {/* eslint-disable-next-line -- it wants what an earlier render or an event left there */}
          {choosing && poll.onAddOption && <NewOption />}
        </>
      ),
    },
    ref as ForwardedRef<HTMLElement>,
  );
});

function NewOption() {
  const { labels, onAddOption, options, multiple, max, marked, mark, size, disabled } =
    usePoll("PollOptions");
  const [text, setText] = useState("");
  const { run, pending, error, reset } = useAsyncAction<void, [string]>(
    async (_, added) => onAddOption?.(added),
    {
      onSuccess: () => setText(""),
    },
  );
  const add = () => {
    const wanted = text.trim();
    if (!wanted) return;
    const known = options.find(({ label }) => label.toLowerCase() === wanted.toLowerCase());
    // The answer is there already: it was meant to be chosen.
    if (!known) run(wanted);
    else {
      if (!multiple) mark([known.id]);
      else if (!marked.includes(known.id) && marked.length < max) mark([...marked, known.id]);
      setText("");
    }
  };
  return (
    <div data-slot="poll-new-option" className="flex min-w-0 flex-wrap gap-2">
      <Input
        className="min-w-0 flex-1"
        size={size}
        value={text}
        aria-label={labels.newOption}
        placeholder={labels.newOption}
        disabled={disabled}
        onChange={(event) => {
          setText(event.target.value);
          if (error !== null) reset();
        }}
        onKeyDown={(event) => {
          if (event.key !== "Enter" || event.nativeEvent.isComposing) return;
          // It would send a form around the poll.
          event.preventDefault();
          add();
        }}
      />
      <Button
        variant="outline"
        size={size}
        loading={pending}
        disabled={disabled || text.trim() === ""}
        onClick={add}
      >
        {labels.addOption}
      </Button>
      {error !== null && (
        <span
          role="alert"
          data-slot="poll-add-error"
          className="basis-full text-[0.8125rem]/5 text-destructive"
        >
          {labels.addFailed}
        </span>
      )}
    </div>
  );
}

/** Heavier without being wider: a bold font could need another line, and the rows below would move. */
const heavy = "[-webkit-text-stroke:0.035em_currentColor]";

const rowSizes = {
  sm: "min-h-(--glowyx-poll-height,--spacing(8)) gap-2 px-2.5 py-1 text-[0.8125rem]/5",
  md: "min-h-(--glowyx-poll-height,--spacing(10)) gap-3 px-3 py-1.5 text-sm/5",
};

export interface PollOptionOwnProps {
  /** The `id` of the answer in the poll's `options`. */
  value: string;
  /** What stands in place of the answer's words. */
  children?: ReactNode | undefined;
}

export type PollOptionProps = PollOptionOwnProps &
  Omit<PartProps<"li">, "value" | "render" | "children">;

/**
 * One answer: a radio button or a checkbox with its words, and a bar with its share once the results
 * show. Both have the same places, so nothing moves when one becomes the other.
 */
export const PollOption = forwardRef<HTMLElement, PollOptionProps>(function PollOption(
  { value: id, children, className, ...props },
  ref,
) {
  const poll = usePoll("PollOption");
  const { choosing, disabled, labels, marked, max, multiple, shows, size, value, votes } = poll;
  const locale = useFormatLocale(poll.locale);
  const wordsId = useId();
  const shareId = useId();
  const index = poll.options.findIndex((option) => option.id === id);
  const option = poll.options[index];
  if (!option) return null;

  const own = !choosing && value.includes(id);
  const known = votes[index] ?? 0;
  const share = poll.shares[index] ?? 0;
  // "No votes yet" says it better than a row of 0%.
  const hasShare = shows && poll.count > 0;
  const leads = hasShare && known > 0 && known === Math.max(...votes);
  const written = new Intl.NumberFormat(locale, { style: "percent" }).format(share / 100);
  const said = hasShare
    ? labels.result({ label: option.label, share: written, votes: known, own })
    : own
      ? labels.own
      : "";

  const inside = (
    <>
      {hasShare && (
        <span
          data-slot="poll-track"
          aria-hidden="true"
          className="absolute inset-0 -z-1 overflow-hidden rounded-[inherit]"
        >
          <span
            data-slot="poll-bar"
            className={cn(
              "block h-full w-(--glowyx-poll-share) bg-(--glowyx-poll-fill,--theme(--color-primary))/12 transition-[width] duration-500 ease-out [print-color-adjust:exact] motion-reduce:transition-none",
              leads && "bg-(--glowyx-poll-fill,--theme(--color-primary))/20",
              poll.grows && "starting:w-0",
              // Forced colours take the fill away: its end is a line.
              share > 0 && "forced-colors:border-[Highlight] forced-colors:border-e-4",
            )}
            style={{ "--glowyx-poll-share": `${share}%` } as CSSProperties}
          />
        </span>
      )}
      {choosing ? (
        multiple ? (
          <Checkbox
            value={id}
            disabled={!marked.includes(id) && marked.length >= max}
            aria-labelledby={wordsId}
            aria-describedby={said ? shareId : undefined}
          />
        ) : (
          <RadioGroupItem
            value={id}
            aria-labelledby={wordsId}
            aria-describedby={said ? shareId : undefined}
          />
        )
      ) : (
        // The place of the field, when the reader's own vote has to be marked.
        value.length > 0 && (
          <span data-slot="poll-own" aria-hidden="true" className="size-4 shrink-0 text-primary">
            {own && <CheckIcon strokeWidth={2.75} className="glowyx size-4" />}
          </span>
        )
      )}
      {option.media != null && option.media !== false && (
        <span
          data-slot="poll-media"
          className="flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-md [&>:is(img,svg:not([class*='size-']))]:size-full [&>img]:object-cover"
        >
          {option.media}
        </span>
      )}
      <span
        id={wordsId}
        data-slot="poll-label"
        className={cn("wrap-anywhere min-w-0 flex-1", leads && heavy)}
      >
        {children ?? option.label}
      </span>
      {said && (
        <span id={shareId} data-slot="poll-said" className="sr-only" suppressHydrationWarning>
          {`, ${said}`}
        </span>
      )}
      <span
        data-slot="poll-share"
        aria-hidden="true"
        // Its place is kept while there is nothing to show, or a long answer would break anew.
        className={cn("min-w-[3em] shrink-0 text-end tabular-nums", leads && heavy)}
        suppressHydrationWarning
      >
        {hasShare && written}
      </span>
    </>
  );

  if (!choosing) {
    return (
      <li
        ref={ref as ForwardedRef<HTMLLIElement>}
        data-slot="poll-option"
        data-own={own ? "" : undefined}
        data-leading={leads ? "" : undefined}
        className={cn(
          "relative isolate flex min-w-0 items-center rounded-(--glowyx-poll-radius,--theme(--radius-lg)) border border-transparent bg-muted/60 text-foreground forced-colors:border-[CanvasText]",
          rowSizes[size],
          className,
        )}
        {...props}
      >
        {inside}
      </li>
    );
  }
  return (
    // biome-ignore lint/a11y/noLabelWithoutControl: the radio button or the checkbox is in it
    <label
      ref={ref as ForwardedRef<HTMLLabelElement>}
      data-slot="poll-option"
      data-leading={leads ? "" : undefined}
      className={cn(
        choiceClasses.surface,
        choiceClasses.selected,
        choiceClasses.states,
        "isolate items-center",
        disabled && "cursor-(--glowyx-cursor-disabled,not-allowed)",
        rowSizes[size],
        className,
      )}
      {...(props as Omit<PartProps<"label">, "render">)}
    >
      {inside}
    </label>
  );
});

export type PollFooterProps = PartProps<"div">;

/** The button, how many took part and when it closes. What you put in it stands at its end. */
export const PollFooter = forwardRef<HTMLDivElement, PollFooterProps>(function PollFooter(
  { children, ...props },
  ref,
) {
  const poll = usePoll("PollFooter");
  const { choosing, closed, count, labels, marked, disabled, pending, shows } = poll;
  const locale = useFormatLocale(poll.locale);
  const written = new Intl.NumberFormat(locale).format(count);
  const facts: ReactNode[] = [];
  if (!choosing && !shows) facts.push(labels.waiting);
  else if (poll.knowsVotes || shows) {
    if (count === 0) facts.push(labels.empty);
    else facts.push((poll.countsPeople ? labels.people : labels.votes)(count, written));
  }
  if (closed) facts.push(labels.closed);
  else if (poll.closesAt !== null)
    facts.push(
      labels.closes(
        <RelativeTime value={poll.closesAt} format="always" locale={poll.locale} now={poll.now} />,
      ),
    );

  return usePart(
    "div",
    "poll-footer",
    "flex min-h-8 min-w-0 flex-wrap items-center gap-x-3 gap-y-2 text-muted-foreground text-[0.8125rem]/5",
    {
      ...props,
      children: (
        <>
          {choosing && (
            <Button
              size="sm"
              loading={pending}
              disabled={disabled || marked.length === 0}
              onClick={poll.vote}
            >
              {poll.failed ? labels.retry : labels.vote}
            </Button>
          )}
          {poll.failed && choosing && (
            <span role="alert" data-slot="poll-error" className="text-destructive">
              {labels.failed}
            </span>
          )}
          <span data-slot="poll-facts" className="min-w-0">
            {facts.map((fact, index) => (
              // biome-ignore lint/suspicious/noArrayIndexKey: two texts at most, always in this order.
              <span key={index} suppressHydrationWarning>
                {index > 0 && <span aria-hidden="true">{" \u00b7 "}</span>}
                {fact}
              </span>
            ))}
          </span>
          {poll.change && (
            <Button variant="link" size="sm" className="-mx-1 px-1" onClick={poll.change}>
              {labels.change}
            </Button>
          )}
          {children}
        </>
      ),
    },
    ref as ForwardedRef<HTMLElement>,
  );
});
