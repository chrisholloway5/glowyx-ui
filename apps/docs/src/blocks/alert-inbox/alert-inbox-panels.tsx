"use client";

import { cn } from "cn";
import {
  Button,
  Input,
  LocalTime,
  NativeSelect,
  NativeSelectOption,
  SectionItemTitle,
  SelectionBar,
  SelectionBarAction,
  SelectionBarActions,
  SelectionBarClear,
  SelectionBarCount,
  safeUrl,
  Timeline,
  TimelineContent,
  TimelineItem,
  TimelineMarker,
  TimelineTime,
  TimelineTitle,
} from "glowyx-ui";
import {
  type FormEvent,
  type KeyboardEvent,
  type ReactNode,
  type RefObject,
  useEffect,
  useId,
  useRef,
  useState,
} from "react";
import type { labels as ourLabels } from "./alert-inbox-data";
import { type AlertGroup, isAsleep, type Person } from "./alert-inbox-rules";

export type AskKind = "give" | "sleep" | "close";

/** A question that stands open: what for, where, and about which rows. */
export interface Ask {
  kind: AskKind;
  place: "detail" | "bar";
  ids: string[];
  /** The ids of the alarms that were in those rows when it was asked. */
  alerts: string[];
}

/** What an answer brings along. */
export interface Extra {
  value?: string | undefined;
  note?: string | undefined;
  /** Of all alarms in the rows, only these. */
  only?: readonly string[] | undefined;
}

interface Shared {
  labels: typeof ourLabels;
  count: Intl.NumberFormat;
  me: Person;
  people: readonly Person[];
  causes: readonly { id: string; label: string }[];
  sleeps: readonly { minutes: number; label: string }[];
  ask: Ask | undefined;
  onCancel: () => void;
  question: (kind: AskKind, targets: readonly AlertGroup[], place: Ask["place"]) => void;
  /** Nothing where alarms can only be read. */
  act:
    | ((
        kind: "take" | "give" | "sleep" | "wake" | "close" | "reopen",
        targets: readonly AlertGroup[],
        extra?: Extra,
      ) => void)
    | undefined;
  pending: boolean;
}

/** What has to be known before alarms are given on, put to sleep or closed. */
function Question({
  labels,
  people,
  causes,
  sleeps,
  kind,
  what,
  pending,
  onSubmit,
  onCancel,
}: Pick<Shared, "labels" | "people" | "causes" | "sleeps" | "pending" | "onCancel"> & {
  kind: AskKind;
  /** Which alarms, where that can't be seen. */
  what?: string | undefined;
  onSubmit: (extra: Extra) => void;
}) {
  const id = useId();
  const [chosen, setChosen] = useState("");
  const [note, setNote] = useState("");
  const field = useRef<HTMLSelectElement>(null);
  useEffect(() => field.current?.focus(), []);
  const choices =
    kind === "give"
      ? people.map((person) => [person.id, person.name] as const)
      : kind === "sleep"
        ? sleeps.map((sleep) => [String(sleep.minutes), sleep.label] as const)
        : causes.map((cause) => [cause.id, cause.label] as const);
  // One that is offered no more isn't sent either.
  const value = choices.some(([key]) => key === chosen) ? chosen : "";
  const name = { give: labels.person, sleep: labels.duration, close: labels.cause }[kind];
  const go = { give: labels.giveNow, sleep: labels.sleepNow, close: labels.closeNow }[kind];
  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (value) onSubmit({ value, note: kind === "close" ? note.trim() : "" });
  };
  return (
    <form
      data-slot="alert-inbox-question"
      className="flex min-w-0 flex-col gap-2 rounded-lg border border-border bg-background p-3"
      onSubmit={submit}
      onKeyDown={(event: KeyboardEvent) => {
        // While a word is being composed, Escape is about that word.
        if (event.key !== "Escape" || event.nativeEvent.isComposing) return;
        event.preventDefault();
        event.stopPropagation();
        onCancel();
      }}
    >
      {what && (
        <p className="font-medium text-sm wrap-anywhere">
          <bdi>{what}</bdi>
        </p>
      )}
      <label htmlFor={id} className="font-medium text-sm">
        {name}
      </label>
      <NativeSelect
        ref={field}
        id={id}
        required
        value={value}
        onChange={(event) => setChosen(event.target.value)}
      >
        <NativeSelectOption value="">{labels.pick}</NativeSelectOption>
        {choices.map(([key, label]) => (
          <NativeSelectOption key={key} value={key}>
            {label}
          </NativeSelectOption>
        ))}
      </NativeSelect>
      {kind === "close" && (
        <Input
          aria-label={labels.note}
          placeholder={labels.note}
          value={note}
          onChange={(event) => setNote(event.target.value)}
        />
      )}
      <div className="flex flex-wrap gap-2">
        <Button type="submit" size="sm" loading={pending}>
          {go}
        </Button>
        <Button type="button" variant="ghost" size="sm" onClick={onCancel}>
          {labels.cancel}
        </Button>
      </div>
    </form>
  );
}

/** How many places an alarm comes from, and how much of its course, is written out. */
const SOURCES = 5;
const STEPS = 50;

/** One alarm with all that is known about it. */
export function Detail({
  group,
  now,
  heading,
  severity,
  several,
  locale,
  timeZone,
  ...shared
}: Shared & {
  group: AlertGroup;
  now: number;
  heading: RefObject<HTMLElement | null>;
  /** How grave it is, in words. */
  severity: string;
  /** How often it has come in, in words. */
  several: string;
  locale: string;
  timeZone: string | undefined;
}) {
  const { labels, count, me, people, act, pending, ask, question, onCancel } = shared;
  const moment = (value: number) => <LocalTime value={value} locale={locale} timeZone={timeZone} />;
  // The address comes with the data: one that runs a script is no link.
  const link = safeUrl(group.runbook)?.href;
  const open = group.status === "open";
  const asleep = isAsleep(group, now);
  const mine = me.id !== "" && group.owner?.id === me.id;
  const events = group.events.slice(0, STEPS);
  const left = group.events.length - events.length;
  const rest = group.sources.length - SOURCES;
  const sources = new Intl.ListFormat(locale).format([
    ...group.sources.slice(0, SOURCES),
    ...(rest > 0 ? [labels.andMore(rest, count.format(rest))] : []),
  ]);
  const facts: [string, ReactNode][] = [
    ...(sources ? [[labels.source, <bdi key="source">{sources}</bdi>] as [string, ReactNode]] : []),
    [labels.came, <bdi key="came">{several}</bdi>],
    [labels.first, moment(group.firstAt)],
    [labels.last, moment(group.lastAt)],
    [labels.owner, group.owner ? <bdi key="owner">{group.owner.name}</bdi> : labels.nobody],
  ];
  return (
    <div className="flex min-w-0 flex-col gap-4 p-4 wrap-anywhere">
      <SectionItemTitle ref={heading} tabIndex={-1}>
        <bdi>{group.title}</bdi>
      </SectionItemTitle>
      <p className="font-medium text-sm">
        <bdi>{severity}</bdi>
        {!open && <> · {labels.isClosed}</>}
        {asleep && (
          <>
            {" · "}
            {labels.asleepUntil} {moment(group.sleepUntil as number)}
          </>
        )}
      </p>
      {act && (
        <div className="flex flex-wrap gap-2">
          {open ? (
            <>
              <Button
                size="sm"
                disabled={mine || pending}
                focusableWhenDisabled
                onClick={() => act("take", [group])}
              >
                {group.owner && !mine ? labels.takeFrom(group.owner.name) : labels.take}
              </Button>
              {people.length > 0 && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => question("give", [group], "detail")}
                >
                  {labels.give}
                </Button>
              )}
              {asleep ? (
                <Button
                  variant="outline"
                  size="sm"
                  disabled={pending}
                  focusableWhenDisabled
                  onClick={() => act("wake", [group])}
                >
                  {labels.wake}
                </Button>
              ) : (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => question("sleep", [group], "detail")}
                >
                  {labels.sleep}
                </Button>
              )}
              <Button
                variant="outline"
                size="sm"
                onClick={() => question("close", [group], "detail")}
              >
                {labels.close}
              </Button>
            </>
          ) : (
            // A button of its own: the focus mustn't go from Take to this one when somebody else closes it.
            <Button
              key="reopen"
              variant="outline"
              size="sm"
              loading={pending}
              onClick={() => act("reopen", [group])}
            >
              {labels.reopen}
            </Button>
          )}
        </div>
      )}
      {ask && act && (
        <Question
          key={`${ask.kind}:${group.id}`}
          {...shared}
          kind={ask.kind}
          onSubmit={(extra) => act(ask.kind, [group], { ...extra, only: ask.alerts })}
          onCancel={onCancel}
        />
      )}
      <dl className="grid min-w-0 grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-1 text-sm">
        {facts.map(([name, value], i) => (
          // biome-ignore lint/suspicious/noArrayIndexKey: always the same ones, in the same order.
          <div key={i} className="contents">
            <dt className="text-muted-foreground">{name}</dt>
            <dd className="min-w-0">{value}</dd>
          </div>
        ))}
      </dl>
      {link && (
        <p className="text-sm">
          <a className="font-medium underline underline-offset-4" href={link}>
            {labels.help}
          </a>
        </p>
      )}
      {events.length > 0 && (
        <Timeline size="sm" label={labels.course}>
          {events.map((event, i) => (
            // biome-ignore lint/suspicious/noArrayIndexKey: two hundred of one minute may say the same. Counted from the first, as new ones come before it.
            <TimelineItem key={group.events.length - i}>
              <TimelineMarker />
              <TimelineContent>
                <TimelineTitle>
                  <bdi>{event.text}</bdi>
                </TimelineTitle>
                <TimelineTime dateTime={new Date(event.at).toISOString()}>
                  {moment(event.at)}
                </TimelineTime>
              </TimelineContent>
            </TimelineItem>
          ))}
        </Timeline>
      )}
      {left > 0 && (
        <p className="text-muted-foreground text-sm">{labels.earlier(left, count.format(left))}</p>
      )}
    </div>
  );
}

/** What can be done with the chosen alarms together, and what a letter asks about one of them. */
export function Bar({
  targets,
  asked,
  what,
  onClear,
  list,
  locale,
  ...shared
}: Shared & {
  /** The chosen ones. */
  targets: readonly AlertGroup[];
  /** Those that the question is about: with a letter that may be one that isn't chosen. */
  asked: readonly AlertGroup[];
  what: string;
  onClear: () => void;
  /** Gets the focus back when the bar goes. */
  list: RefObject<HTMLElement | null>;
  locale: string;
}) {
  const { labels, count, me, people, act, pending, ask, question, onCancel } = shared;
  if (!act) return null;
  const open = targets.every((group) => group.status === "open");
  const others = targets.filter((group) => group.owner && group.owner.id !== me.id).length;
  return (
    <div className={cn("sticky bottom-0 flex min-w-0 flex-col gap-2 empty:hidden", ask && "p-2")}>
      {ask && asked.length > 0 && (
        <Question
          key={`${ask.kind}:${ask.ids.join()}`}
          {...shared}
          kind={ask.kind}
          what={what}
          onSubmit={(extra) => act(ask.kind, asked, { ...extra, only: ask.alerts })}
          onCancel={onCancel}
        />
      )}
      <SelectionBar
        label={labels.actions}
        count={targets.length}
        onClear={onClear}
        target={list}
        strategy="sticky"
        labels={labels.bar}
        locale={locale}
      >
        <SelectionBarCount />
        {/* Each one straight inside: those in a fragment would go into the menu together. */}
        <SelectionBarActions>
          {open && (
            <SelectionBarAction loading={pending} onClick={() => act("take", targets)}>
              {others > 0 ? labels.takeMany(others, count.format(others)) : labels.take}
            </SelectionBarAction>
          )}
          {open && (
            <SelectionBarAction onClick={() => question("close", targets, "bar")}>
              {labels.close}
            </SelectionBarAction>
          )}
          {open && (
            <SelectionBarAction onClick={() => question("sleep", targets, "bar")}>
              {labels.sleep}
            </SelectionBarAction>
          )}
          {open && people.length > 0 && (
            <SelectionBarAction onClick={() => question("give", targets, "bar")}>
              {labels.give}
            </SelectionBarAction>
          )}
          {!open && (
            <SelectionBarAction loading={pending} onClick={() => act("reopen", targets)}>
              {labels.reopen}
            </SelectionBarAction>
          )}
        </SelectionBarActions>
        <SelectionBarClear />
      </SelectionBar>
    </div>
  );
}
