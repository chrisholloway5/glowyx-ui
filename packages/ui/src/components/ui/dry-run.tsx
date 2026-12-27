"use client";

import { cn } from "cn";
import { BanIcon, PencilIcon, PlusIcon, Trash2Icon } from "lucide-react";
import {
  type FormEvent,
  type ForwardedRef,
  forwardRef,
  type ReactNode,
  useEffect,
  useRef,
  useState,
} from "react";
import { useAnnounce } from "../../hooks/use-announce.js";
import { useAsyncAction } from "../../hooks/use-async-action.js";
import { useFocusHandover } from "../../hooks/use-focus-handover.js";
import { useFormatLocale } from "../../hooks/use-format-locale.js";
import { useMergedRefs } from "../../hooks/use-merged-refs.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { holdOf, isNumberTyped, isSamePlan } from "../../lib/dry-run-hold.js";
import { dryRunWords } from "../../lib/dry-run-words.js";
import { Alert, AlertDescription, AlertTitle } from "./alert.js";
import { Button } from "./button.js";
import { ChoiceChip, ChoiceChips } from "./choice-chips.js";
import { Field, FieldError, FieldLabel } from "./field.js";
import { Input } from "./input.js";
import {
  Item,
  ItemContent,
  ItemDescription,
  ItemList,
  ItemMedia,
  ItemMeta,
  ItemTitle,
} from "./item-list.js";
import { Skeleton } from "./skeleton.js";
import { VirtualList } from "./virtual-list.js";

export type PlannedChangeKind = "add" | "change" | "remove" | "skip";

export interface PlannedChange {
  id: string;
  kind: PlannedChangeKind;
  /** The record's name. */
  title: string;
  href?: string | undefined;
  /** What changes. */
  detail?: ReactNode | undefined;
  /** Why it is left out. */
  reason?: ReactNode | undefined;
}

export interface DryRunPlan {
  /** How many of each kind there are, also those not listed. */
  counts: Record<PlannedChangeKind, number>;
  items: readonly PlannedChange[];
  /** More of them can be loaded. */
  more?: boolean | undefined;
}

export interface DryRunLabels {
  /** Default "Adds 12, changes 340, removes 3". The numbers come formatted. */
  summary: (parts: readonly { kind: PlannedChangeKind; count: number; text: string }[]) => string;
  /** The word on a row. Default "Add", "Change", "Remove" and "Leave out". */
  kind: (kind: PlannedChangeKind) => string;
  /** Default "All". */
  all: string;
  /** Names the chips. Default "Show". */
  filter: string;
  /** Names the list. Default "Planned changes". */
  list: string;
  /** Default "Nothing has been changed yet". */
  untouched: string;
  /** While it runs. Default "Under way". */
  running: string;
  /** Default "Working out what would happen". */
  planning: string;
  /** Default "Nothing to do: no record would change". */
  nothing: string;
  /** Default "The data changed meanwhile". */
  outdated: string;
  /** Default "What would happen couldn't be worked out". */
  error: string;
  /** Default "Work it out again". */
  planAgain: string;
  /** Default "Show more". */
  more: string;
  /** Under a list that isn't whole. Default "Lists 100 of 340". */
  listed: (listed: string, count: string) => string;
  /** Why it holds. Default "More than expected". */
  held: string;
  /** Default "Removes 3 records, and 3 is the limit". `value` is the count as a number. */
  overRemove: (count: string, limit: string, value: number) => string;
  /** Default "Changes 340 records, and 300 is the limit". */
  overChange: (count: string, limit: string, value: number) => string;
  /** Default "Touches 355 of 400 records". */
  overShare: (count: string, total: string, value: number) => string;
  /** Default "Touches 355 records, and 350 were expected". */
  overExpected: (count: string, expected: string, value: number) => string;
  /** Names the field. Default "Type 3 to go on". */
  type: (count: string) => string;
  /** Said when it is missing. Default "Type 3 in the field to go on". */
  missing: (count: string) => string;
  /** Said once it has run. Default "Started". */
  ran: string;
  /** Default "That didn't work. Try again.". */
  failed: string;
}

export interface DryRunOwnProps {
  /** What would happen, from the server. `null` while there is none. */
  plan: DryRunPlan | null;
  /** Whether it is being worked out, ready, out of date or failed. Default `"ready"`. */
  status?: "planning" | "ready" | "outdated" | "error" | undefined;
  /** At these numbers, or at this share of `total` touched, it holds. Default none. */
  stopAt?: { remove?: number; change?: number; share?: number } | undefined;
  /** How many records there are, for `stopAt.share`. Default none. */
  total?: number | undefined;
  /** How many records one expected to be touched. More than that holds it. Default none. */
  expected?: number | undefined;
  /** Runs it. A promise makes the button load. */
  onRun: () => unknown;
  /** Works the plan out again. Default none. */
  onPlanAgain?: (() => unknown) | undefined;
  /** Loads more records, when `plan.more`. Default none. */
  onLoadMore?: (() => unknown) | undefined;
  /** The button that runs it, such as "Import 352 customers". */
  runLabel: string;
  /** A heading. Default none. */
  title?: ReactNode | undefined;
  /** The level of the heading. Default `3`. */
  headingLevel?: 2 | 3 | 4 | 5 | 6 | undefined;
  /** Default `"md"`. */
  size?: "sm" | "md" | "lg" | undefined;
  /** The language of the numbers. Default: the visitor's. */
  locale?: Intl.LocalesArgument | undefined;
  /** Its words, for another language. */
  labels?: Partial<DryRunLabels> | undefined;
}

export type DryRunProps = DryRunOwnProps &
  Omit<PartProps<"div">, keyof DryRunOwnProps | "children">;

const kinds: readonly PlannedChangeKind[] = ["add", "change", "remove", "skip"];
const none: DryRunPlan["counts"] = { add: 0, change: 0, remove: 0, skip: 0 };
const icons = { add: PlusIcon, change: PencilIcon, remove: Trash2Icon, skip: BanIcon };

const sizes = { sm: "gap-2 p-3 text-sm", md: "gap-3 p-4 text-sm", lg: "gap-4 p-6 text-base" };

interface RunFormProps extends Pick<DryRunOwnProps, "runLabel"> {
  /** The number of the plan: with another one the field is empty again. */
  at: number;
  held: { number: number; reason: string } | null;
  text: (n: number) => string;
  say: DryRunLabels;
  pending: boolean;
  onRun: () => void;
}

/** The button, and the field that guards it. By itself, so that typing draws none of the records. */
function RunForm({ at, held, text, say, pending, runLabel, onRun }: RunFormProps) {
  const input = useRef<HTMLInputElement>(null);
  const [guard, setGuard] = useState({ at, typed: "", wrong: false });
  if (guard.at !== at) setGuard({ at, typed: "", wrong: false });

  function submit(event: FormEvent) {
    event.preventDefault();
    event.stopPropagation();
    if (held && !isNumberTyped(guard.typed, held.number, text)) {
      setGuard({ ...guard, wrong: true });
      input.current?.focus();
      return;
    }
    onRun();
  }

  return (
    <form
      noValidate
      data-slot="dry-run-form"
      className="flex min-w-0 flex-col gap-3"
      onSubmit={submit}
    >
      {held && (
        <>
          <Alert variant="warning" size="sm" role="none">
            <AlertTitle>{say.held}</AlertTitle>
            <AlertDescription suppressHydrationWarning>{held.reason}</AlertDescription>
          </Alert>
          <Field invalid={guard.wrong}>
            <FieldLabel suppressHydrationWarning>{say.type(text(held.number))}</FieldLabel>
            <Input
              ref={input}
              value={guard.typed}
              inputMode="numeric"
              autoComplete="off"
              readOnly={pending}
              onValueChange={(typed) => setGuard({ at, typed, wrong: false })}
            />
            {guard.wrong && (
              <FieldError match role="alert" suppressHydrationWarning>
                {say.missing(text(held.number))}
              </FieldError>
            )}
          </Field>
        </>
      )}
      <Button type="submit" className="self-start" loading={pending}>
        {runLabel}
      </Button>
    </form>
  );
}

interface Kept {
  plan: DryRunPlan | null;
  status: DryRunOwnProps["status"];
  /** Counts the plans. */
  at: number;
  /** Whether this plan was run. Of one that was begun and failed nobody here knows how much was done. */
  run: "no" | "begun" | "done";
}

/**
 * What an action would add, change and remove, before it runs. Past `stopAt` or `expected` the button
 * wants the number typed in. It reckons nothing itself: the plan comes from the server.
 */
export const DryRun = forwardRef<HTMLElement, DryRunProps>(function DryRun(
  {
    plan,
    status = "ready",
    stopAt,
    total,
    expected,
    onRun,
    onPlanAgain,
    onLoadMore,
    runLabel,
    title,
    headingLevel = 3,
    size = "md",
    locale: givenLocale,
    labels,
    className,
    ...props
  },
  forwardedRef,
) {
  const say = { ...dryRunWords, ...labels };
  const locale = useFormatLocale(givenLocale);
  const format = new Intl.NumberFormat(locale);
  const text = (n: number) => format.format(n);
  const root = useRef<HTMLElement>(null);
  const ref = useMergedRefs(root, forwardedRef);
  const line = useRef<HTMLParagraphElement>(null);
  const planButton = useRef<HTMLElement>(null);

  // A new plan, not one that only brought more rows, empties the guard and forgets the run.
  const [kept, setKept] = useState<Kept>({ plan, status, at: 0, run: "no" });
  if (kept.plan !== plan || kept.status !== status) {
    const goesOn = kept.status === status && isSamePlan(kept.plan, plan);
    setKept(goesOn ? { ...kept, plan } : { plan, status, at: kept.at + 1, run: "no" });
  }
  const [filter, setFilter] = useState<string>("all");

  // One place for what went wrong: the newest, and only as long as it is about this plan.
  const [failure, setFailure] = useState<{ at: number; error: unknown } | null>(null);
  const options = { onError: (error: unknown, at: number) => setFailure({ at, error }) };
  const run = useAsyncAction(async (_, at: number) => {
    await onRun();
    // Of another plan, which came meanwhile, nothing has run.
    setKept((last) => (last.at === at ? { ...last, run: "done" } : last));
  }, options);
  const again = useAsyncAction<unknown, [number]>(async () => onPlanAgain?.(), options);
  const more = useAsyncAction<unknown, [number]>(async () => onLoadMore?.(), options);
  const start = (action: { run: (at: number) => unknown }) => {
    setFailure(null);
    action.run(kept.at);
  };

  const counts = plan?.counts ?? none;
  const present = kinds.filter((kind) => counts[kind] > 0);
  const nothing = present.every((kind) => kind === "skip");
  const held = plan ? holdOf(plan, { stopAt, total, expected }, text, say) : null;
  const state =
    status !== "ready" ? status : !plan ? "planning" : nothing ? "empty" : held ? "over" : "ready";
  const summary = say.summary(
    present.map((kind) => ({ kind, count: counts[kind], text: text(counts[kind]) })),
  );
  const shown = present.includes(filter as PlannedChangeKind) ? filter : "all";
  const isShown = (kind: PlannedChangeKind) => shown === "all" || kind === shown;
  const items = (plan?.items ?? []).filter(({ kind }) => isShown(kind));
  const count = present.filter(isShown).reduce((sum, kind) => sum + counts[kind], 0);

  // Never to the button that runs it: whoever presses Enter again and again on "Show more" would run it.
  useFocusHandover(root, kept, () => planButton.current ?? line.current ?? root.current);

  const { announce, region } = useAnnounce({ delay: 100 });
  const said = useRef(kept);
  useEffect(() => {
    const { at, run } = said.current;
    said.current = kept;
    if (at !== kept.at) {
      if (state === "planning") announce(say.planning);
      else if (state === "outdated") announce(say.outdated);
      else if (state === "error") announce(say.error);
      else announce(state === "empty" ? say.nothing : summary);
    } else if (run !== kept.run && kept.run === "done") {
      // Whoever pressed the button is on the line by now, and hears it there.
      if (line.current?.ownerDocument.activeElement !== line.current) announce(say.ran);
    }
  });

  const planAgain = onPlanAgain && (
    <Button
      ref={planButton}
      variant="outline"
      size="sm"
      loading={again.pending}
      onClick={() => start(again)}
    >
      {say.planAgain}
    </Button>
  );

  /** In the long list a row stands in a list item already. */
  const row = (item: PlannedChange, alone?: boolean) => {
    const Icon = icons[item.kind];
    return (
      <Item
        key={item.id}
        href={item.href}
        data-kind={item.kind}
        render={alone ? <div /> : undefined}
      >
        <ItemMedia>
          <Icon aria-hidden="true" />
        </ItemMedia>
        <ItemContent>
          <ItemTitle lines={3} className="line-clamp-none">
            <bdi>{item.title}</bdi>
          </ItemTitle>
          {(item.detail ?? item.reason) != null && (
            <ItemDescription lines={3} className="line-clamp-none" render={<div />}>
              {item.detail}
              {item.reason != null && <div>{item.reason}</div>}
            </ItemDescription>
          )}
        </ItemContent>
        <ItemMeta>{say.kind(item.kind)}</ItemMeta>
      </Item>
    );
  };

  const Heading = `h${headingLevel}` as const;
  let lineText = kept.run === "no" ? say.untouched : "";
  if (run.pending) lineText = say.running;
  else if (kept.run === "done") lineText = say.ran;
  return usePart(
    "div",
    "dry-run",
    cn(
      "wrap-break-word relative flex w-full min-w-0 flex-col rounded-xl border border-border bg-card text-card-foreground focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring",
      sizes[size],
      className,
    ),
    {
      ...props,
      children: (
        <>
          {region}
          {title != null && (
            <Heading data-slot="dry-run-title" className="m-0 font-semibold text-base">
              {title}
            </Heading>
          )}
          {state === "planning" && (
            <div data-slot="dry-run-planning" className="flex flex-col gap-2">
              <span>{say.planning}</span>
              <Skeleton className="h-4 w-2/3" />
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
            </div>
          )}
          {state === "outdated" && (
            <Alert variant="warning" size="sm" role="none">
              <AlertTitle>{say.outdated}</AlertTitle>
              {planAgain}
            </Alert>
          )}
          {state === "error" && (
            <Alert variant="error" size="sm" role="none">
              <AlertTitle>{say.error}</AlertTitle>
              {planAgain}
            </Alert>
          )}
          {state !== "planning" && state !== "error" && plan && (
            <>
              <p data-slot="dry-run-summary" className="m-0 font-medium" suppressHydrationWarning>
                {nothing && present.length === 0 ? say.nothing : summary}
              </p>
              {present.length > 1 && (
                <ChoiceChips
                  size="sm"
                  aria-label={say.filter}
                  value={shown}
                  onValueChange={(next) => setFilter(next ?? "all")}
                >
                  <ChoiceChip value="all">{say.all}</ChoiceChip>
                  {present.map((kind) => (
                    <ChoiceChip key={kind} value={kind}>
                      <span data-slot="dry-run-chip" suppressHydrationWarning>
                        {`${say.kind(kind)} ${text(counts[kind])}`}
                      </span>
                    </ChoiceChip>
                  ))}
                </ChoiceChips>
              )}
              {items.length > 100 ? (
                <VirtualList
                  items={items}
                  getKey={(item) => item.id}
                  label={say.list}
                  strategy="window"
                  estimate={56}
                  className="h-96"
                >
                  {(item) => row(item, true)}
                </VirtualList>
              ) : (
                items.length > 0 && (
                  <ItemList aria-label={say.list}>{items.map((item) => row(item))}</ItemList>
                )
              )}
              {items.length < count && (
                <p
                  data-slot="dry-run-listed"
                  className="m-0 text-muted-foreground"
                  suppressHydrationWarning
                >
                  {say.listed(text(items.length), text(count))}
                </p>
              )}
              {plan.more && onLoadMore && (
                <Button
                  variant="outline"
                  size="sm"
                  className="self-start"
                  loading={more.pending}
                  onClick={() => start(more)}
                >
                  {say.more}
                </Button>
              )}
              {nothing && present.length > 0 && (
                <p data-slot="dry-run-note" className="m-0">
                  {say.nothing}
                </p>
              )}
            </>
          )}
          {lineText && (
            <p
              ref={line}
              tabIndex={-1}
              data-slot="dry-run-line"
              className="m-0 rounded-sm text-muted-foreground focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring"
            >
              {lineText}
            </p>
          )}
          {failure?.at === kept.at && (
            <Alert variant="error" size="sm">
              <AlertDescription>
                {failure.error instanceof Error && failure.error.message
                  ? failure.error.message
                  : say.failed}
              </AlertDescription>
            </Alert>
          )}
          {(state === "ready" || state === "over") && kept.run !== "done" && (
            <RunForm
              {...{ held, text, say, runLabel }}
              at={kept.at}
              pending={run.pending}
              onRun={() => {
                setKept({ ...kept, run: "begun" });
                start(run);
              }}
            />
          )}
        </>
      ),
    },
    ref as ForwardedRef<HTMLElement>,
    { "data-size": size, "data-state": state, tabIndex: -1 },
  );
});
