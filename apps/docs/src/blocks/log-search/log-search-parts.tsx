"use client";

import { cn } from "cn";
import {
  Button,
  CopyButton,
  DescriptionItem,
  DescriptionList,
  DescriptionTerm,
  DescriptionValue,
  parseAnsi,
} from "glowyx-ui";
import { Fragment, type KeyboardEvent, memo, useRef, useState } from "react";
import { type LogCount, timeOf } from "./log-search-answer";
import type { labels as ourLabels } from "./log-search-data";
import { canAsk, type LogSearchEntry, valuesOf } from "./log-search-query";

export type Labels = typeof ourLabels;

/** The text without the codes that colour it in a terminal. */
const plain = (text: string) =>
  text.includes("\u001b")
    ? parseAnsi(text)
        .lines.map((spans) => spans.map((span) => span.text).join(""))
        .join("\n")
    : text;

/** The entries, drawn again only when something about them has changed. */
export const Rows = memo(function Rows({
  entries,
  open,
  labels,
  clock,
  moment,
  nameOf,
  onToggle,
  narrow,
}: {
  entries: readonly LogSearchEntry[];
  open: readonly string[];
  labels: Labels;
  /** For the rows, and for an entry in full. */
  clock: Intl.DateTimeFormat;
  moment: Intl.DateTimeFormat;
  nameOf: (id: string) => string;
  onToggle: (id: string) => void;
  narrow: (field: string, value: string, not: boolean) => void;
}) {
  return (
    <table aria-label={labels.entries} className="w-full table-fixed border-collapse text-sm">
      <thead>
        <tr className="border-border border-b text-start">
          <th scope="col" className="w-24 py-1 pe-2 text-start font-medium">
            {labels.time}
          </th>
          <th scope="col" className="py-1 text-start font-medium">
            {labels.message}
          </th>
        </tr>
      </thead>
      <tbody>
        {entries.map((entry) => {
          const isOpen = open.includes(entry.id);
          const time = timeOf(entry.time);
          return (
            <Fragment key={entry.id}>
              <tr className="border-border border-b align-top">
                <td className="py-1 pe-2 tabular-nums wrap-anywhere">
                  <bdi>{time !== undefined && clock.format(time)}</bdi>
                  {entry.level && (
                    <span
                      className={cn(
                        "block text-xs",
                        entry.level === "error"
                          ? "font-semibold text-destructive"
                          : "text-muted-foreground",
                      )}
                    >
                      <bdi>{entry.level}</bdi>
                    </span>
                  )}
                </td>
                <td className="min-w-0 py-1">
                  <button
                    type="button"
                    data-slot="log-search-entry"
                    aria-expanded={isOpen}
                    className="block min-h-6 w-full rounded-sm text-start wrap-anywhere focus-visible:outline-2 focus-visible:outline-ring focus-visible:outline-solid"
                    onClick={() => onToggle(entry.id)}
                  >
                    {entry.source && (
                      <bdi className="me-2 text-muted-foreground">{entry.source}</bdi>
                    )}
                    <bdi dir="ltr">{plain(entry.text)}</bdi>
                  </button>
                </td>
              </tr>
              {isOpen && (
                <tr className="border-border border-b">
                  <td colSpan={2} className="min-w-0 py-2">
                    <Values
                      entry={entry}
                      time={time === undefined ? undefined : moment.format(time)}
                      labels={labels}
                      nameOf={nameOf}
                      narrow={narrow}
                    />
                  </td>
                </tr>
              )}
            </Fragment>
          );
        })}
      </tbody>
    </table>
  );
});

/** One entry with all it says, and a way to search for each value or without it. */
function Values({
  entry,
  time,
  labels,
  nameOf,
  narrow,
}: {
  entry: LogSearchEntry;
  time: string | undefined;
  labels: Labels;
  nameOf: (id: string) => string;
  narrow: (field: string, value: string, not: boolean) => void;
}) {
  const all = Object.entries(valuesOf(entry));
  // The source is often one of its values too, under a name of its own.
  const values = all.filter(
    ([field, value]) =>
      field !== "source" || !all.some(([other, same]) => other !== field && same === value),
  );
  return (
    // biome-ignore lint/a11y/useSemanticElements: no form fields, so no fieldset.
    <div className="flex min-w-0 flex-col gap-2" role="group" aria-label={labels.values}>
      <DescriptionList layout="stacked">
        {time && (
          <DescriptionItem>
            <DescriptionTerm>{labels.time}</DescriptionTerm>
            <DescriptionValue>
              <bdi>{time}</bdi>
            </DescriptionValue>
          </DescriptionItem>
        )}
        {values.map(([field, value]) => (
          <DescriptionItem key={field}>
            <DescriptionTerm>
              <bdi className="wrap-anywhere">{nameOf(field)}</bdi>
            </DescriptionTerm>
            <DescriptionValue>
              <bdi className="wrap-anywhere">{value}</bdi>
              {canAsk(field) && (
                <span className="ms-2 inline-flex flex-wrap gap-1 align-middle">
                  <Button
                    variant="outline"
                    size="sm"
                    aria-label={labels.onlyOf(nameOf(field), value)}
                    onClick={() => narrow(field, value, false)}
                  >
                    {labels.only}
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    aria-label={labels.withoutOf(nameOf(field), value)}
                    onClick={() => narrow(field, value, true)}
                  >
                    {labels.without}
                  </Button>
                </span>
              )}
            </DescriptionValue>
          </DescriptionItem>
        ))}
        <DescriptionItem>
          <DescriptionTerm>{labels.message}</DescriptionTerm>
          <DescriptionValue>
            <bdi dir="ltr" className="wrap-anywhere whitespace-pre-wrap">
              {plain(entry.text)}
            </bdi>
          </DescriptionValue>
        </DescriptionItem>
      </DescriptionList>
      <CopyButton
        variant="outline"
        size="sm"
        className="self-start"
        value={() => JSON.stringify(entry, null, 2)}
        label={labels.copyEntry}
        copiedLabel={labels.copied}
        errorLabel={labels.copyFailed}
        showLabel
      />
    </div>
  );
}

/** The entries over time. One stop of Tab; the arrows move, and a press narrows to that stretch. */
export function Bars({
  bars,
  to,
  labels,
  number,
  clock,
  onChoose,
}: {
  bars: readonly LogCount[];
  /** Where the last one ends. */
  to: number;
  labels: Labels;
  number: Intl.NumberFormat;
  clock: Intl.DateTimeFormat;
  onChoose: (window: { from: number; to: number }) => void;
}) {
  const [at, setAt] = useState(0);
  /** The one under the pointer, or with the focus: its numbers stand below for those who see. */
  const [shown, setShown] = useState<number>();
  const root = useRef<HTMLOListElement>(null);
  const most = Math.max(1, ...bars.map(({ count }) => count));
  const sum = (key: "count" | "errors") => bars.reduce((all, bar) => all + bar[key], 0);
  const current = Math.min(at, bars.length - 1);
  const counted = (count: number, errors: number) =>
    labels.counted(count, number.format(count), errors, number.format(errors));
  const say = ({ at, count, errors }: LogCount) =>
    labels.bar(clock.format(at), counted(count, errors));
  const pointed = shown === undefined ? undefined : bars[shown];
  const onKeyDown = (event: KeyboardEvent) => {
    const rtl = getComputedStyle(event.currentTarget).direction === "rtl";
    const by = { ArrowLeft: rtl ? 1 : -1, ArrowRight: rtl ? -1 : 1 }[event.key];
    const next =
      by !== undefined
        ? current + by
        : event.key === "Home"
          ? 0
          : event.key === "End"
            ? bars.length - 1
            : undefined;
    // With Alt the browser goes back.
    if (next === undefined || event.altKey || event.ctrlKey || event.metaKey) return;
    event.preventDefault();
    const index = Math.max(0, Math.min(bars.length - 1, next));
    setAt(index);
    root.current?.querySelectorAll("button")[index]?.focus();
  };
  return (
    <figure className="flex min-w-0 flex-col gap-1">
      <figcaption className="text-muted-foreground text-sm">
        <bdi>{counted(sum("count"), sum("errors"))}</bdi>
      </figcaption>
      <ol
        ref={root}
        aria-label={labels.bars}
        className="flex h-16 min-w-0 items-end"
        onKeyDown={onKeyDown}
        onBlur={() => setShown(undefined)}
        onPointerLeave={() => setShown(undefined)}
      >
        {bars.map((bar, i) => (
          // biome-ignore lint/suspicious/noArrayIndexKey: while it is live all of them move on, and the focus stays.
          <li key={i} className="flex h-full min-w-0 flex-1 items-end">
            <button
              type="button"
              tabIndex={i === current ? 0 : -1}
              aria-label={say(bar)}
              className="flex h-full w-full min-w-0 flex-col justify-end px-px hover:bg-accent focus-visible:outline-2 focus-visible:outline-ring focus-visible:outline-solid"
              onPointerEnter={() => setShown(i)}
              onFocus={() => {
                setAt(i);
                setShown(i);
              }}
              onClick={() => onChoose({ from: bar.at, to: bars[i + 1]?.at ?? to })}
            >
              <span
                aria-hidden="true"
                className="block w-full bg-destructive forced-colors:bg-[Highlight]"
                style={{ height: `${(100 * bar.errors) / most}%` }}
              />
              <span
                aria-hidden="true"
                className="block w-full bg-primary/60 forced-colors:bg-[CanvasText]"
                style={{ height: `${(100 * (bar.count - bar.errors)) / most}%` }}
              />
            </button>
          </li>
        ))}
      </ol>
      {bars[0] && (
        <div
          aria-hidden="true"
          data-slot="log-search-axis"
          className="text-muted-foreground text-xs tabular-nums"
        >
          <p className="flex justify-between gap-4">
            <bdi>{clock.format(bars[0].at)}</bdi>
            <bdi className="text-end">{clock.format(to)}</bdi>
          </p>
          <p className="min-h-4 text-center text-foreground">{pointed && say(pointed)}</p>
        </div>
      )}
      <table className="sr-only">
        <caption>{labels.bars}</caption>
        <thead>
          <tr>
            <th scope="col">{labels.time}</th>
            <th scope="col">{labels.count}</th>
            <th scope="col">{labels.errors}</th>
          </tr>
        </thead>
        <tbody>
          {bars.map((bar, i) => (
            // biome-ignore lint/suspicious/noArrayIndexKey: as above
            <tr key={i}>
              <th scope="row">{clock.format(bar.at)}</th>
              <td>{number.format(bar.count)}</td>
              <td>{number.format(bar.errors)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  );
}
