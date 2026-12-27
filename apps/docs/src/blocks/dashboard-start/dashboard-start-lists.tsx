"use client";

import { cn } from "cn";
import {
  addDays,
  Badge,
  Button,
  buttonVariants,
  daysBetween,
  formatDate,
  formatTimeOfDay,
  InlineMessage,
  Link,
  useAnnounce,
} from "glowyx-ui";
import { CheckIcon } from "lucide-react";
import { type ReactNode, useEffect, useRef, useState } from "react";
import type { labels as ourLabels, Waiting } from "./dashboard-start-data";
import type { Planned, useWaiting, WaitingRow } from "./dashboard-start-rows";

type Labels = typeof ourLabels;
type Kinds = Readonly<Record<string, { name: string; icon: ReactNode }>>;

const list = "-mx-2 list-none text-sm";
/** The focus is shown inside the row, as the card would cut it off. */
const line =
  "min-w-0 border-border px-2 not-first:border-t focus-visible:rounded-md focus-visible:outline-(length:--glowyx-ring-width,3px) focus-visible:-outline-offset-3 focus-visible:outline-ring";

interface WaitingListProps {
  queue: ReturnType<typeof useWaiting>;
  limit: number;
  kinds: Kinds;
  labels: Labels;
  locale: string;
  /** `null` until it is known. */
  today: string | null;
  agoOf: (moment: string) => string;
  canAct: boolean;
  onDone: (id: string) => unknown;
  onUndo: ((id: string) => unknown) | undefined;
}

export function WaitingList({
  queue,
  limit,
  kinds,
  labels,
  locale,
  today,
  agoOf,
  canAct,
  onDone,
  onUndo,
}: WaitingListProps) {
  const { rows, finish, reopen } = queue;
  const { announce, region } = useAnnounce();
  const [showsAll, setShowsAll] = useState(false);
  const root = useRef<HTMLUListElement>(null);
  const shown = showsAll ? rows : rows.slice(0, limit);
  const hidden = rows.length - shown.length;

  /** By the time an answer comes the rows are others. */
  const latest = useRef({ rows, shown });
  useEffect(() => {
    latest.current = { rows, shown };
  });

  const elementOf = (id: string | undefined) =>
    Array.from(root.current?.children ?? []).find(
      (one) => (one as HTMLElement).dataset.id === id,
    ) as HTMLElement | undefined;
  /** Whoever has gone on to something else meanwhile stays there. */
  const hasGoneOn = (id: string) => {
    const { activeElement } = document;
    return activeElement !== document.body && !elementOf(id)?.contains(activeElement);
  };

  async function done({ item: { id }, item }: WaitingRow) {
    const outcome = await finish(item, () => onDone(id), labels.notDone);
    if (!outcome.isDone) {
      if (outcome.problem) announce(outcome.problem);
      return;
    }
    const now = latest.current;
    const others = now.rows.filter((one) => one.item.id !== id);
    announce(
      labels.left(others.filter(({ phase }) => phase === "open" || phase === "busy").length),
    );
    if (hasGoneOn(id)) return;
    const at = now.shown.findIndex((one) => one.item.id === id);
    const next = now.shown.find((one, place) => place > at && one.phase === "open");
    // The row and not its button: a second press of Enter would do the next thing unread.
    elementOf(next?.item.id ?? id)?.focus();
  }

  async function undo({ item: { id }, item }: WaitingRow) {
    const outcome = await reopen(item, () => onUndo?.(id), labels.notUndone);
    const said = outcome.isDone ? labels.back : outcome.problem;
    if (said) announce(said);
    if (outcome.isDone && !hasGoneOn(id)) elementOf(id)?.focus();
  }

  const dueOf = (due: string) => {
    if (today === null) return labels.due.later(formatDate(due, { locale, dateStyle: "medium" }));
    const days = daysBetween(today, due);
    if (days === 0) return labels.due.today;
    if (days === 1) return labels.due.tomorrow;
    // A weekday alone says which one only within a week.
    const isNear = Math.abs(days) < 7;
    const name = formatDate(due, {
      locale,
      parts: isNear ? { weekday: "long" } : { month: "short", day: "numeric" },
    });
    return days < 0 ? labels.due.past(name) : labels.due.later(name);
  };

  return (
    <>
      <ul
        ref={root}
        // Safari takes a list without bullets for none.
        // biome-ignore lint/a11y/noRedundantRoles: see above
        role="list"
        aria-label={labels.waiting}
        className={list}
      >
        {shown.map((row) => {
          const { item, phase, problem } = row;
          const isDone = phase === "done" || phase === "undoing";
          const isLate = item.due !== undefined && today !== null && item.due < today;
          return (
            <li
              key={item.id}
              data-id={item.id}
              tabIndex={-1}
              className={cn(
                line,
                "grid grid-cols-[1.25rem_minmax(0,1fr)] items-start gap-x-3 gap-y-2 py-3 @md/dashboard:grid-cols-[1.25rem_minmax(0,1fr)_auto]",
              )}
            >
              <Sign kind={item.kind === undefined ? undefined : kinds[item.kind]} isDone={isDone} />
              <div className="min-w-0">
                <RowText
                  item={item}
                  isDone={isDone}
                  due={
                    item.due !== undefined && (
                      <span
                        className={cn(
                          "inline-block",
                          isLate ? "text-destructive" : "text-foreground",
                        )}
                        suppressHydrationWarning
                      >
                        {dueOf(item.due)}
                      </span>
                    )
                  }
                  since={agoOf(item.since)}
                  doneLabel={labels.done}
                />
                {problem && (
                  <InlineMessage tone="error" className="mt-1">
                    {problem}
                  </InlineMessage>
                )}
              </div>
              <Step
                row={row}
                labels={labels}
                canAct={canAct}
                onDone={() => done(row)}
                onUndo={onUndo && (() => undo(row))}
              />
            </li>
          );
        })}
      </ul>
      {hidden > 0 && (
        <Button
          variant="ghost"
          size="sm"
          className="mt-1 -ms-2 self-start"
          onClick={() => {
            setShowsAll(true);
            const first = rows[limit]?.item.id;
            requestAnimationFrame(() => elementOf(first)?.focus());
          }}
        >
          {labels.moreWaiting(hidden)}
        </Button>
      )}
      {region}
    </>
  );
}

/** What kind of thing it is, as a sign with its name, or that it is done. */
function Sign({
  kind,
  isDone,
}: {
  kind: { name: string; icon: ReactNode } | undefined;
  isDone: boolean;
}) {
  return (
    <span className="flex h-5 items-center text-muted-foreground [&>svg]:size-4 [&>svg]:shrink-0">
      {isDone ? <CheckIcon aria-hidden="true" className="text-success" /> : kind?.icon}
      {kind && <span className="sr-only">{kind.name}</span>}
    </span>
  );
}

/** Both lines are the link, so that its name says who waits, for what and since when. */
function RowText({
  item: { title, from, href },
  isDone,
  due,
  since,
  doneLabel,
}: {
  item: Waiting;
  isDone: boolean;
  due: ReactNode;
  since: string;
  doneLabel: string;
}) {
  if (isDone) {
    // As many lines as before, so that the rows below it stay where they are.
    return (
      <div className="wrap-break-word min-w-0 text-muted-foreground">
        <s className="block font-medium">{title}</s>
        <span className="mt-0.5 block text-pretty">
          {from} <span aria-hidden="true">·</span> {since} <span aria-hidden="true">·</span>{" "}
          <span className="text-foreground">{doneLabel}</span>
        </span>
      </div>
    );
  }
  return (
    <a
      href={href}
      className="group wrap-break-word block min-w-0 rounded-sm focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring"
    >
      <span className="block font-medium underline decoration-foreground/25 underline-offset-4 group-hover:decoration-foreground">
        {title}
      </span>{" "}
      <span
        className="mt-0.5 block text-pretty text-muted-foreground"
        // The server and the browser may write the time differently.
        suppressHydrationWarning
      >
        {from} <span aria-hidden="true">·</span> {since}
        {due && (
          <>
            {" "}
            <span aria-hidden="true">·</span> {due}
          </>
        )}
      </span>
    </a>
  );
}

function Step({
  row: { item, phase },
  labels,
  canAct,
  onDone,
  onUndo,
}: {
  row: WaitingRow;
  labels: Labels;
  canAct: boolean;
  onDone: () => unknown;
  onUndo: (() => unknown) | undefined;
}) {
  const { title, action } = item;
  const look =
    "col-start-2 h-auto min-h-8 max-w-full justify-self-start whitespace-normal py-1 wrap-anywhere @max-md/dashboard:min-h-11 @md/dashboard:col-start-3 @md/dashboard:max-w-40 @md/dashboard:justify-self-end";
  if (phase === "done" || phase === "undoing") {
    if (!onUndo) return null;
    return (
      <Button
        variant="ghost"
        size="sm"
        aria-label={labels.undoOf(title)}
        loading={phase === "undoing"}
        onClick={onUndo}
        className={look}
      >
        {labels.undo}
      </Button>
    );
  }
  if (!action) return null;
  if (action.href) {
    return (
      <a
        href={action.href}
        aria-label={action.name}
        className={cn(buttonVariants({ variant: "outline", size: "sm" }), look)}
      >
        {action.label}
      </a>
    );
  }
  if (!canAct) return null;
  return (
    <Button
      variant="outline"
      size="sm"
      aria-label={action.name}
      loading={phase === "busy"}
      onClick={onDone}
      className={look}
    >
      {action.label}
    </Button>
  );
}

interface DayListProps {
  plan: readonly Planned[];
  today: string;
  labels: Labels;
  locale: string;
}

/** By the hour. What is over stays where it was, and turns quiet. */
export function DayList({ plan, today, labels, locale }: DayListProps) {
  const timeOf = (wall: string) => formatTimeOfDay(wall, { locale });
  return (
    <ul
      // biome-ignore lint/a11y/noRedundantRoles: Safari takes a list without bullets for none.
      role="list"
      aria-label={labels.day}
      className={list}
    >
      {plan.map(({ event, from, to, phase }) => {
        const isOver = phase === "over";
        // One that began yesterday or ends tomorrow has only the hour that is today.
        const begins = from !== null && from.slice(0, 10) === today;
        const ends = to !== null && to < `${addDays(today, 1)}T` ? timeOf(to) : null;
        const about = [ends && begins ? labels.until(ends) : null, event.place].filter(Boolean);
        return (
          <li
            key={event.id}
            className={cn(
              line,
              "grid grid-cols-[4.75rem_minmax(0,1fr)_auto] items-start gap-x-3 py-3",
              isOver && "text-muted-foreground",
            )}
          >
            <span
              className={cn("min-w-0 tabular-nums", !isOver && "font-medium")}
              suppressHydrationWarning
            >
              {from === null
                ? labels.allDay
                : begins
                  ? timeOf(from)
                  : ends
                    ? labels.until(ends)
                    : labels.allDay}
            </span>
            <div className="wrap-break-word min-w-0">
              <p className={cn("min-w-0", !isOver && "font-medium")}>
                {event.href ? (
                  <Link
                    href={event.href}
                    variant="quiet"
                    className={cn(
                      "underline decoration-foreground/25",
                      isOver ? "text-muted-foreground" : "text-foreground",
                    )}
                  >
                    {event.title}
                  </Link>
                ) : (
                  event.title
                )}
                {isOver && <span className="sr-only"> ({labels.over})</span>}
              </p>
              {about.length > 0 && (
                <p className="mt-0.5 text-muted-foreground" suppressHydrationWarning>
                  {about.join(" · ")}
                </p>
              )}
            </div>
            {phase === "running" && from !== null && (
              <Badge variant="secondary">{labels.running}</Badge>
            )}
          </li>
        );
      })}
    </ul>
  );
}
