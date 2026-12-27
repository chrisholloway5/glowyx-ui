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
  Timeline,
  TimelineContent,
  TimelineItem,
  TimelineMarker,
  TimelineTime,
  TimelineTitle,
} from "glowyx-ui";
import {
  type FormEvent,
  type ReactNode,
  type RefObject,
  useEffect,
  useId,
  useRef,
  useState,
} from "react";
import type { labels as ourLabels } from "./alert-inbox-data";
import { type AlertGroup, isAsleep, type Person, safeLink } from "./alert-inbox-rules";

export type AskKind = "give" | "sleep" | "close";

/** A question that stands open: what for, where, and about which rows. */
export interface Ask {
  kind: AskKind;
  place: "detail" | "bar";
  ids: string[];
}

interface Shared {
  labels: typeof ourLabels;
  me: Person;
  people: readonly Person[];
  causes: readonly { id: string; label: string }[];
  sleeps: readonly { minutes: number; label: string }[];
  ask: Ask | undefined;
  setAsk: (ask: Ask | undefined) => void;
  question: (kind: AskKind, targets: readonly AlertGroup[], place: Ask["place"]) => void;
  /** Nothing where alarms can only be read. */
  act:
    | ((
        kind: "take" | "give" | "sleep" | "wake" | "close" | "reopen",
        targets: readonly AlertGroup[],
        extra?: string,
      ) => unknown)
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
  pending,
  onSubmit,
  onCancel,
}: Pick<Shared, "labels" | "people" | "causes" | "sleeps" | "pending"> & {
  kind: AskKind;
  onSubmit: (extra: string) => void;
  onCancel: () => void;
}) {
  const id = useId();
  const [value, setValue] = useState("");
  const [note, setNote] = useState("");
  const field = useRef<HTMLSelectElement>(null);
  useEffect(() => {
    // Where the question was asked from, to go back to on Cancel.
    const from = document.activeElement as HTMLElement | null;
    field.current?.focus();
    return () => {
      if (from?.isConnected && document.activeElement === document.body) from.focus();
    };
  }, []);
  const choices =
    kind === "give"
      ? people.map((person) => [person.id, person.name] as const)
      : kind === "sleep"
        ? sleeps.map((sleep) => [String(sleep.minutes), sleep.label] as const)
        : causes.map((cause) => [cause.id, cause.label] as const);
  const name = { give: labels.person, sleep: labels.duration, close: labels.cause }[kind];
  const go = { give: labels.give2, sleep: labels.sleep2, close: labels.close2 }[kind];
  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (value) onSubmit(kind === "close" ? `${value}\n${note}` : value);
  };
  return (
    <form
      data-slot="alert-inbox-question"
      className="flex min-w-0 flex-col gap-2 rounded-lg border border-border bg-background p-3"
      onSubmit={submit}
    >
      <label htmlFor={id} className="font-medium text-sm">
        {name}
      </label>
      <NativeSelect
        ref={field}
        id={id}
        required
        value={value}
        onChange={(event) => setValue(event.target.value)}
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

const asked = (ask: Ask | undefined, place: Ask["place"]) =>
  ask && ask.place === place ? ask : undefined;

/** One alarm with all that is known about it. */
export function Detail({
  group,
  now,
  heading,
  locale,
  timeZone,
  ...shared
}: Shared & {
  group: AlertGroup;
  now: number;
  heading: RefObject<HTMLHeadingElement | null>;
  locale: string;
  timeZone: string | undefined;
}) {
  const { labels, me, act, pending, ask, setAsk, question } = shared;
  const count = new Intl.NumberFormat(locale);
  const moment = (value: number) => <LocalTime value={value} locale={locale} timeZone={timeZone} />;
  const link = safeLink(group.runbook);
  const open = group.status === "open";
  const asleep = isAsleep(group, now);
  const mine = group.owner?.id === me.id;
  const here = asked(ask, "detail");
  const form = here?.ids.includes(group.id) ? here : undefined;
  const facts: [string, ReactNode][] = [
    [labels.source, <bdi key="source">{group.source}</bdi>],
    [labels.came, labels.times(count.format(group.count))],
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
        {labels.severities[group.severity]}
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
              <Button
                variant="outline"
                size="sm"
                onClick={() => question("give", [group], "detail")}
              >
                {labels.give}
              </Button>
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
            <Button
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
      {form && act && (
        <Question
          key={`${form.kind}:${group.id}`}
          {...shared}
          kind={form.kind}
          onSubmit={(extra) => act(form.kind, [group], extra)}
          onCancel={() => setAsk(undefined)}
        />
      )}
      <dl className="grid min-w-0 grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-1 text-sm">
        {facts.map(([name, value]) => (
          <div key={name} className="contents">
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
      {group.events.length > 0 && (
        <Timeline size="sm" label={labels.course}>
          {group.events.map((event) => (
            <TimelineItem key={`${event.at}:${event.text}`}>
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
    </div>
  );
}

/** What can be done with the chosen alarms together. */
export function Bar({
  targets,
  onClear,
  ...shared
}: Shared & { targets: readonly AlertGroup[]; onClear: () => void }) {
  const { labels, act, pending, ask, setAsk, question } = shared;
  if (!act) return null;
  const form = asked(ask, "bar");
  const about = form ? targets.filter((group) => form.ids.includes(group.id)) : [];
  const open = targets.every((group) => group.status === "open");
  return (
    <div className={cn("sticky bottom-0 flex min-w-0 flex-col gap-2 empty:hidden", form && "p-2")}>
      {form && about.length > 0 && (
        <Question
          key={`${form.kind}:${form.ids.join()}`}
          {...shared}
          kind={form.kind}
          onSubmit={(extra) => act(form.kind, about, extra)}
          onCancel={() => setAsk(undefined)}
        />
      )}
      <SelectionBar count={targets.length} onClear={onClear} strategy="sticky">
        <SelectionBarCount />
        <SelectionBarActions>
          {open ? (
            <>
              <SelectionBarAction loading={pending} onClick={() => act("take", targets)}>
                {labels.take}
              </SelectionBarAction>
              <SelectionBarAction onClick={() => question("close", targets, "bar")}>
                {labels.close}
              </SelectionBarAction>
              <SelectionBarAction onClick={() => question("sleep", targets, "bar")}>
                {labels.sleep}
              </SelectionBarAction>
              <SelectionBarAction onClick={() => question("give", targets, "bar")}>
                {labels.give}
              </SelectionBarAction>
            </>
          ) : (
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
