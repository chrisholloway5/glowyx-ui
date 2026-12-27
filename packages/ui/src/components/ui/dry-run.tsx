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
import { useMergedRefs } from "../../hooks/use-merged-refs.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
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
  /** Why it holds. Default "More than expected". */
  held: string;
  /** Default "Removes 3 records, and 3 is the limit". */
  overRemove: (count: string) => string;
  /** Default "Changes 340 records, and 300 is the limit". */
  overChange: (count: string, limit: string) => string;
  /** Default "Touches 355 of 400 records". */
  overShare: (count: string, total: string) => string;
  /** Default "Touches 355 records, and 350 were expected". */
  overExpected: (count: string, expected: string) => string;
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
const verbs = { add: "adds", change: "changes", remove: "removes", skip: "leaves out" };
const words = { add: "Add", change: "Change", remove: "Remove", skip: "Leave out" };
const icons = { add: PlusIcon, change: PencilIcon, remove: Trash2Icon, skip: BanIcon };

const defaults: DryRunLabels = {
  summary: (parts) => {
    const text = parts.map(({ kind, text }) => `${verbs[kind]} ${text}`).join(", ");
    return text.charAt(0).toUpperCase() + text.slice(1);
  },
  kind: (kind) => words[kind],
  all: "All",
  filter: "Show",
  list: "Planned changes",
  untouched: "Nothing has been changed yet",
  planning: "Working out what would happen",
  nothing: "Nothing to do: no record would change",
  outdated: "The data changed meanwhile",
  error: "What would happen couldn’t be worked out",
  planAgain: "Work it out again",
  more: "Show more",
  held: "More than expected",
  overRemove: (count) => `Removes ${count} records, which is at or over the limit`,
  overChange: (count, limit) => `Changes ${count} records, and ${limit} is the limit`,
  overShare: (count, total) => `Touches ${count} of ${total} records`,
  overExpected: (count, expected) => `Touches ${count} records, and ${expected} were expected`,
  type: (count) => `Type ${count} to go on`,
  missing: (count) => `Type ${count} in the field to go on`,
  ran: "Started",
  failed: "That didn’t work. Try again.",
};

const sizes = { sm: "gap-2 p-3 text-sm", md: "gap-3 p-4 text-sm", lg: "gap-4 p-6 text-base" };

/** Why it holds, and the number to type. */
function hold(
  { counts }: DryRunPlan,
  { stopAt = {}, total, expected }: Pick<DryRunOwnProps, "stopAt" | "total" | "expected">,
  text: (n: number) => string,
  say: DryRunLabels,
) {
  const touched = counts.add + counts.change + counts.remove;
  const { remove, change, share } = stopAt;
  if (remove !== undefined && counts.remove > 0 && counts.remove >= remove) {
    return { number: counts.remove, reason: say.overRemove(text(counts.remove)) };
  }
  if (change !== undefined && counts.change > 0 && counts.change >= change) {
    return { number: counts.change, reason: say.overChange(text(counts.change), text(change)) };
  }
  if (share !== undefined && total && touched > 0 && touched / total >= share) {
    return { number: touched, reason: say.overShare(text(touched), text(total)) };
  }
  if (expected !== undefined && touched > expected) {
    return { number: touched, reason: say.overExpected(text(touched), text(expected)) };
  }
  return null;
}

/** What may be typed for a number: with and without the separators of the reader's language. */
function writings(number: number, locale: Intl.LocalesArgument): string[] {
  return [
    new Intl.NumberFormat(locale).format(number),
    new Intl.NumberFormat(locale, { useGrouping: false }).format(number),
    String(number),
    new Intl.NumberFormat("en-US").format(number),
  ].map(bare);
}

const bare = (text: string) => text.replace(/[\s‎‏؜]/g, "");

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
    size = "md",
    locale,
    labels,
    className,
    ...props
  },
  forwardedRef,
) {
  const say = { ...defaults, ...labels };
  const format = new Intl.NumberFormat(locale);
  const text = (n: number) => format.format(n);
  const root = useRef<HTMLElement>(null);
  const ref = useMergedRefs(root, forwardedRef);
  const input = useRef<HTMLInputElement>(null);

  // A new plan, not one that only brought more rows, empties the guard and forgets the run.
  const signature = `${status} ${plan ? kinds.map((kind) => plan.counts[kind]).join() : ""}`;
  const [kept, setKept] = useState({ signature, typed: "", wrong: false, ran: false });
  if (kept.signature !== signature) {
    setKept({ signature, typed: "", wrong: false, ran: false });
  }
  const [filter, setFilter] = useState<string>("all");

  const run = useAsyncAction(async () => {
    await onRun();
    setKept((last) => ({ ...last, ran: true }));
  });
  const again = useAsyncAction(async () => onPlanAgain?.());
  const more = useAsyncAction(async () => onLoadMore?.());

  const present = plan ? kinds.filter((kind) => plan.counts[kind] > 0) : [];
  const nothing = present.every((kind) => kind === "skip");
  const held = plan ? hold(plan, { stopAt, total, expected }, text, say) : null;
  const state =
    status !== "ready" ? status : !plan ? "planning" : nothing ? "empty" : held ? "over" : "ready";
  const summary = say.summary(
    present.map((kind) => ({
      kind,
      count: plan?.counts[kind] ?? 0,
      text: text(plan?.counts[kind] ?? 0),
    })),
  );
  const shown = present.includes(filter as PlannedChangeKind) ? filter : "all";
  const items = plan?.items.filter((item) => shown === "all" || item.kind === shown) ?? [];

  const { announce, region } = useAnnounce({ delay: 100 });
  const spoken = useRef(signature);
  useEffect(() => {
    if (spoken.current === signature) return;
    spoken.current = signature;
    if (state === "planning") announce(say.planning);
    else if (state === "outdated") announce(say.outdated);
    else if (state === "error") announce(say.error);
    else announce(state === "empty" ? say.nothing : summary);
  });

  useFocusHandover(
    root,
    `${state} ${plan?.more} ${kept.ran}`,
    () => root.current?.querySelector<HTMLElement>("button, a[href]") ?? root.current,
  );

  function submit(event: FormEvent) {
    event.preventDefault();
    event.stopPropagation();
    if (held && !writings(held.number, locale).includes(bare(kept.typed))) {
      setKept({ ...kept, wrong: true });
      input.current?.focus();
      return;
    }
    run.run();
  }

  const failure = run.error ?? again.error ?? more.error;
  const planAgain = onPlanAgain && (
    <Button variant="outline" size="sm" loading={again.pending} onClick={() => again.run()}>
      {say.planAgain}
    </Button>
  );

  const row = (item: PlannedChange) => {
    const Icon = icons[item.kind];
    return (
      <Item key={item.id} href={item.href} data-kind={item.kind}>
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

  return usePart(
    "div",
    "dry-run",
    cn(
      "wrap-break-word relative flex min-w-0 flex-col rounded-xl border border-border bg-card text-card-foreground focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring",
      sizes[size],
      className,
    ),
    {
      ...props,
      children: (
        <>
          {region}
          {title != null && (
            <h3 data-slot="dry-run-title" className="m-0 font-semibold text-base">
              {title}
            </h3>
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
              <p data-slot="dry-run-summary" className="m-0 font-medium">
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
                      {say.kind(kind)} {text(plan.counts[kind])}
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
                  {(item) => <ItemList aria-label={say.list}>{row(item)}</ItemList>}
                </VirtualList>
              ) : (
                items.length > 0 && <ItemList aria-label={say.list}>{items.map(row)}</ItemList>
              )}
              {plan.more && onLoadMore && (
                <Button
                  variant="outline"
                  size="sm"
                  className="self-start"
                  loading={more.pending}
                  onClick={() => more.run()}
                >
                  {say.more}
                </Button>
              )}
              {nothing && present.length > 0 && <p className="m-0">{say.nothing}</p>}
            </>
          )}
          <p data-slot="dry-run-untouched" className="m-0 text-muted-foreground">
            {kept.ran ? say.ran : say.untouched}
          </p>
          {failure != null && (
            <Alert variant="error" size="sm">
              <AlertDescription>
                {failure instanceof Error && failure.message ? failure.message : say.failed}
              </AlertDescription>
            </Alert>
          )}
          {(state === "ready" || state === "over") && !kept.ran && (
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
                    <AlertDescription>{held.reason}</AlertDescription>
                  </Alert>
                  <Field invalid={kept.wrong}>
                    <FieldLabel>{say.type(text(held.number))}</FieldLabel>
                    <Input
                      ref={input}
                      value={kept.typed}
                      inputMode="numeric"
                      autoComplete="off"
                      readOnly={run.pending}
                      onValueChange={(typed) => setKept({ ...kept, typed, wrong: false })}
                    />
                    {kept.wrong && (
                      <FieldError match role="alert">
                        {say.missing(text(held.number))}
                      </FieldError>
                    )}
                  </Field>
                </>
              )}
              <Button type="submit" className="self-start" loading={run.pending}>
                {runLabel}
              </Button>
            </form>
          )}
        </>
      ),
    },
    ref as ForwardedRef<HTMLElement>,
    { "data-size": size, "data-state": state, tabIndex: -1 },
  );
});
