"use client";

import { cn } from "cn";
import {
  Badge,
  Button,
  EmptyState,
  EmptyStateDescription,
  EmptyStateTitle,
  InlineEdit,
  type InlineEditLabels,
  useAnnounce,
  useStableCallback,
} from "glowyx-ui";
import {
  type ComponentPropsWithoutRef,
  type FocusEvent,
  forwardRef,
  type MouseEvent,
  type ReactNode,
  useId,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import {
  type DoubleField,
  type DoublePair,
  type DoubleRecord,
  type MergeActions,
  editLabels as ourEditLabels,
  fields as ourFields,
  labels as ourLabels,
  locale as ourLocale,
  pairs as ourPairs,
  text,
} from "./merge-duplicates-data";
import { sampleActions } from "./merge-duplicates-sample";

/** Buttons don't react for so long after another pair has taken the place of one. */
const HOLD = 400;

export interface MergeDuplicatesProps extends Omit<ComponentPropsWithoutRef<"section">, "title"> {
  title?: ReactNode;
  /** What looks the same, two or three records each. One that is left out was settled elsewhere. */
  pairs?: readonly DoublePair[] | undefined;
  fields?: readonly DoubleField[] | undefined;
  /** Your server. Without it the section shows a sample that changes nothing. */
  actions?: MergeActions | undefined;
  /** The level of the title. Default 2. */
  headingLevel?: 1 | 2 | 3 | undefined;
  labels?: Partial<typeof ourLabels> | undefined;
  editLabels?: Partial<InlineEditLabels> | undefined;
  locale?: string | undefined;
}

type Choice = { from?: string; mended?: string; items?: readonly string[] };
type Reason = "only" | "same" | "fuller" | "newer" | "none";

interface Done {
  pair: string;
  kind: "merge" | "apart";
  label: string;
  seq: number;
  status: "sending" | "done" | "undoing" | "failed";
}

const isEmpty = (value: unknown) =>
  value === undefined || value === null || value === "" || (Array.isArray(value) && !value.length);
const textOf = (value: unknown) =>
  Array.isArray(value) ? value.join(", ") : isEmpty(value) ? "" : String(value);
const itemsOf = (value: unknown): unknown[] =>
  isEmpty(value) ? [] : Array.isArray(value) ? value : [value];
const keyOf = (value: unknown) => JSON.stringify(value) ?? "";

/** The record that was made first. Where a day can't be read, it keeps the order given. */
function oldestOf(records: readonly DoubleRecord[]) {
  const at = (record: DoubleRecord) => Date.parse(record.createdAt) || Number.POSITIVE_INFINITY;
  return [...records].sort((a, b) => at(a) - at(b))[0];
}

/** Which record's value is taken for a field, and why. */
function chosenFirst(records: readonly DoubleRecord[], field: string) {
  const filled = records.filter((record) => !isEmpty(record.values[field]));
  const [first, ...rest] = filled;
  if (!first) return { from: records[0]?.id ?? "", reason: "none" as Reason };
  if (rest.length === 0) return { from: first.id, reason: "only" as Reason };
  const value = (record: DoubleRecord) => textOf(record.values[field]);
  if (rest.every((record) => value(record) === value(first))) {
    return { from: first.id, reason: "same" as Reason };
  }
  const fuller = filled.find((record) =>
    filled.every((other) => value(record).toLowerCase().includes(value(other).toLowerCase())),
  );
  if (fuller) return { from: fuller.id, reason: "fuller" as Reason };
  const newest = [...filled].sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt))[0];
  return { from: (newest ?? first).id, reason: "newer" as Reason };
}

/** Each value of a field with several, once. */
function allOf(records: readonly DoubleRecord[], field: string) {
  const found = new Map<string, unknown>();
  for (const record of records) {
    for (const item of itemsOf(record.values[field])) found.set(keyOf(item), item);
  }
  return found;
}

/** A text with what another one says differently marked. */
function Difference({ value, other, word }: { value: string; other: string; word: string }) {
  if (!value || !other || value === other) return <bdi>{value}</bdi>;
  let start = 0;
  while (start < value.length && value[start] === other[start]) start++;
  let end = 0;
  while (
    end < value.length - start &&
    end < other.length - start &&
    value[value.length - 1 - end] === other[other.length - 1 - end]
  ) {
    end++;
  }
  const middle = value.slice(start, value.length - end);
  if (!middle) return <bdi>{value}</bdi>;
  return (
    <bdi>
      {value.slice(0, start)}
      <mark className="rounded-sm bg-muted text-foreground underline decoration-2 forced-colors:underline">
        {middle}
        <span className="sr-only"> ({word})</span>
      </mark>
      {value.slice(value.length - end)}
    </bdi>
  );
}

/** Two or three records of the same thing side by side, to keep the best of both. */
export const MergeDuplicates = forwardRef<HTMLElement, MergeDuplicatesProps>(
  function MergeDuplicates(
    {
      title = text.title,
      pairs = ourPairs,
      fields = ourFields,
      actions,
      headingLevel = 2,
      labels: ownLabels,
      editLabels = ourEditLabels,
      locale = ourLocale,
      className,
      onFocus,
      onBlur,
      ...props
    },
    ref,
  ) {
    const labels = { ...ourLabels, ...ownLabels };
    const id = useId();
    const Heading = `h${headingLevel}` as "h2";
    const Below = `h${headingLevel + 1}` as "h3";
    const written = new Intl.NumberFormat(locale);
    const list = new Intl.ListFormat(locale, { type: "conjunction" });
    const day = new Intl.DateTimeFormat(locale, { dateStyle: "medium", timeZone: "UTC" });
    const madeOn = (record: DoubleRecord) => {
      const time = new Date(record.createdAt);
      return Number.isNaN(time.getTime()) ? record.createdAt : day.format(time);
    };

    // ---- Which pair is looked at.

    const [gone, setGone] = useState<ReadonlySet<string>>(new Set());
    const goneNow = useRef(gone);
    const change = (next: (ids: Set<string>) => void) => {
      const ids = new Set(goneNow.current);
      next(ids);
      goneNow.current = ids;
      setGone(ids);
    };
    const [done, setDone] = useState<Done | null>(null);
    const [refused, setRefused] = useState<Readonly<Record<string, string>>>({});
    const [notice, setNotice] = useState("");
    const [sampled, setSampled] = useState(false);
    const queue = pairs.filter((pair) => !gone.has(pair.id));
    const [last, setLast] = useState({ id: "", at: 0 });
    const current =
      queue.find((pair) => pair.id === last.id) ?? queue[Math.min(last.at, queue.length - 1)];
    const at = current ? queue.indexOf(current) : 0;
    if (current && (current.id !== last.id || at !== last.at)) setLast({ id: current.id, at });
    const signature = current ? keyOf(current.records) : "";

    // ---- What is chosen in it.

    const [picked, setPicked] = useState<{ of: string; picks: Record<string, Choice> }>({
      of: "",
      picks: {},
    });
    const of = `${current?.id} ${signature}`;
    const picks = picked.of === of ? picked.picks : {};
    const pick = (field: string, value: Choice) =>
      setPicked({ of, picks: { ...picks, [field]: value } });

    const records = current?.records ?? [];
    const kept = current && oldestOf(current.records);
    const rows = fields.map((field) => {
      const own = picks[field.id];
      if (field.many) {
        const all = allOf(records, field.id);
        const items = own?.items ?? [...all.keys()];
        const values = [...all].filter(([key]) => items.includes(key)).map(([, value]) => value);
        return { field, all, items, value: values as unknown, from: "", reason: "none" as Reason };
      }
      const first = chosenFirst(records, field.id);
      const from = own?.from ?? first.from;
      const record = records.find((one) => one.id === from);
      const value = own?.mended ?? record?.values[field.id];
      return { field, all: undefined, items: [], value, from, reason: first.reason };
    });

    // ---- Sending, and taking back.

    const count = useRef(0);
    const latest = useRef(new Map<string, number>());
    const sending = useRef(new Map<string, Promise<boolean>>());
    const { announce, region } = useAnnounce();
    const failedMessage = (result: { ok: boolean; message?: string | undefined } | undefined) =>
      result && !result.ok ? (result.message ?? labels.failed) : "";

    const send = useStableCallback(async (pair: DoublePair, seq: number, job: () => unknown) => {
      let why: string;
      try {
        why = failedMessage((await job()) as { ok: boolean; message?: string } | undefined);
        if (!why && !actions) setSampled(true);
      } catch {
        why = labels.failed;
      }
      // An answer to an older try takes back nothing.
      if (latest.current.get(pair.id) !== seq) return !why;
      if (!why) {
        setDone((now) =>
          now?.seq === seq && now.status === "sending" ? { ...now, status: "done" } : now,
        );
        return true;
      }
      change((ids) => ids.delete(pair.id));
      setDone((now) => (now?.seq === seq ? null : now));
      const label = pair.records.map((record) => record.label);
      const message = labels.refused(list.format(label), why);
      setRefused((all) => ({ ...all, [pair.id]: message }));
      announce(message);
      return false;
    });

    const changedAt = useRef(0);
    const toNext = useRef(false);
    const settle = (kind: Done["kind"]) => {
      if (!current || !kept) return;
      const pair = current;
      const seq = ++count.current;
      latest.current.set(pair.id, seq);
      const server = actions ?? sampleActions;
      const values = Object.fromEntries(
        rows.filter((row) => !isEmpty(row.value)).map((row) => [row.field.id, row.value]),
      );
      change((ids) => ids.add(pair.id));
      setDone({ pair: pair.id, kind, label: kept.label, seq, status: "sending" });
      setRefused((all) => Object.fromEntries(Object.entries(all).filter(([id]) => id !== pair.id)));
      setNotice("");
      toNext.current = true;
      const left = written.format(queue.length - 1);
      announce((kind === "merge" ? labels.merged : labels.apart)(queue.length - 1, left));
      const job =
        kind === "merge"
          ? () => server.merge({ pair: pair.id, keep: kept.id, values })
          : () => server.notSame(pair.id);
      sending.current.set(pair.id, send(pair, seq, job));
    };

    const undo = async () => {
      const last = done;
      if (!last || last.status === "undoing") return;
      const server = actions ?? sampleActions;
      setDone({ ...last, status: "undoing" });
      // It can't be taken back before it has arrived.
      if (!(await sending.current.get(last.pair))) return;
      let why: string;
      try {
        why = failedMessage(await server.undo(last.pair));
      } catch {
        why = labels.failed;
      }
      if (why) {
        setDone((now) => (now?.seq === last.seq ? { ...now, status: "failed" } : now));
        announce(labels.undoFailed);
        return;
      }
      change((ids) => ids.delete(last.pair));
      setDone((now) => (now?.seq === last.seq ? null : now));
      setLast({ id: last.pair, at: 0 });
      toNext.current = true;
      announce(labels.undone);
    };

    // ---- What somebody else does, and the focus.

    const root = useRef<HTMLElement | null>(null);
    const heading = useRef<HTMLHeadingElement>(null);
    const empty = useRef<HTMLDivElement>(null);
    const inside = useRef(false);
    const shown = useRef<{ id: string; of: string } | null>(null);

    // eslint-disable-next-line react-hooks/exhaustive-deps -- it ends by itself: said once for each change
    useLayoutEffect(() => {
      const was = shown.current;
      shown.current = current ? { id: current.id, of } : null;
      if (was && (was.id !== current?.id || was.of !== of)) {
        // eslint-disable-next-line react-hooks/purity -- in an effect, after the render
        changedAt.current = Date.now();
        const same = was.id === current?.id;
        const isOurs = goneNow.current.has(was.id) || toNext.current;
        if (same) {
          setNotice(labels.changed);
          announce(labels.changed);
        } else if (!isOurs && !pairs.some((pair) => pair.id === was.id)) {
          setNotice(labels.settled);
          announce(labels.settled);
        }
      }
      const { activeElement, body } = document;
      const isLost = !activeElement || activeElement === body;
      const wanted = toNext.current && (!was || was.id !== current?.id);
      if (wanted) toNext.current = false;
      if (wanted || (inside.current && isLost)) (heading.current ?? empty.current)?.focus();
    });

    const hold = (event: MouseEvent) => {
      if (Date.now() - changedAt.current >= HOLD && event.detail < 2) return;
      event.preventDefault();
      event.stopPropagation();
    };
    const focusIn = (event: FocusEvent<HTMLElement>) => {
      onFocus?.(event);
      inside.current = true;
    };
    const focusOut = (event: FocusEvent<HTMLElement>) => {
      onBlur?.(event);
      const next = event.relatedTarget as Element | null;
      if (next) inside.current = !!root.current?.contains(next);
    };

    const show = (field: DoubleField, value: unknown, other?: unknown) => {
      if (isEmpty(value)) return <span className="text-muted-foreground">{labels.empty}</span>;
      if (field.render) return field.render(value);
      return <Difference value={textOf(value)} other={textOf(other)} word={labels.differs} />;
    };
    const dropped = rows.flatMap((row) => {
      const lost = row.all
        ? [...row.all].filter(([key]) => !row.items.includes(key)).map(([, value]) => value)
        : records
            .filter((record) => record.id !== row.from)
            .map((record) => record.values[row.field.id])
            .filter((value) => !isEmpty(value) && textOf(value) !== textOf(row.value));
      return lost.map((value) => ({ field: row.field, value }));
    });
    const others = records.filter((record) => record.id !== kept?.id);
    const titleId = `${id}title`;

    return (
      <section
        aria-labelledby={titleId}
        {...props}
        ref={(element) => {
          root.current = element;
          if (typeof ref === "function") ref(element);
          else if (ref) ref.current = element;
        }}
        className={cn(
          "@container flex w-full min-w-0 flex-col gap-4 p-4 text-foreground wrap-anywhere @2xl:p-6",
          className,
        )}
        onFocus={focusIn}
        onBlur={focusOut}
      >
        <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
          <Heading id={titleId} className="font-semibold text-xl">
            {title}
          </Heading>
          <p suppressHydrationWarning className="text-muted-foreground text-sm tabular-nums">
            {labels.left(queue.length, written.format(queue.length))}
          </p>
        </div>
        <div className="flex min-h-9 flex-col justify-center gap-2 text-sm">
          {done && (
            <div className="flex flex-wrap items-center gap-2">
              {/* It takes the room that is left, so that Undo doesn't move as these words change. */}
              <span className="min-w-0 flex-1 basis-40">
                {done.status === "failed"
                  ? labels.undoFailed
                  : done.status === "undoing"
                    ? labels.undoing
                    : done.kind === "apart"
                      ? labels.didApart
                      : done.status === "sending"
                        ? labels.merging
                        : labels.didMerge(done.label)}
              </span>
              <Button
                size="sm"
                variant="outline"
                disabled={done.status === "undoing"}
                focusableWhenDisabled
                onClick={() => void undo()}
              >
                {labels.undo}
              </Button>
            </div>
          )}
          {notice !== "" && (
            <div className="flex flex-wrap items-center gap-2">
              <span>{notice}</span>
              <Button size="sm" variant="ghost" onClick={() => setNotice("")}>
                {labels.dismiss}
              </Button>
            </div>
          )}
          {sampled && !actions && <p className="text-muted-foreground">{labels.sampleNote}</p>}
        </div>
        {current && kept ? (
          <article
            key={current.id}
            aria-labelledby={`${id}pair`}
            className="flex min-w-0 flex-col gap-4 rounded-lg border border-border bg-card p-4 text-card-foreground"
          >
            <Below
              ref={heading}
              id={`${id}pair`}
              tabIndex={-1}
              className="rounded-sm font-semibold text-lg focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring"
            >
              <bdi suppressHydrationWarning>
                {list.format(records.map((record) => record.label))}
              </bdi>
            </Below>
            {refused[current.id] !== undefined && (
              <p role="alert" className="text-destructive text-sm">
                {refused[current.id]}
              </p>
            )}
            <ul aria-label={labels.alike} className="flex flex-wrap gap-2">
              {current.alike.map((reason) => (
                <li key={reason} className="min-w-0">
                  <Badge variant="secondary" className="max-w-full whitespace-normal">
                    {reason}
                  </Badge>
                </li>
              ))}
            </ul>
            <ul className="grid grid-cols-[minmax(0,1fr)] gap-2 text-muted-foreground text-sm @xl:grid-cols-[repeat(auto-fit,minmax(10rem,1fr))]">
              {records.map((record) => (
                <li key={record.id} className="min-w-0">
                  <bdi className="font-medium text-foreground">{record.label}</bdi>
                  <span className="block" suppressHydrationWarning>
                    {labels.made(madeOn(record))}
                  </span>
                  <span className="block">
                    {record.id === kept.id ? labels.keeps : labels.goes}
                  </span>
                </li>
              ))}
            </ul>
            {rows.map((row) => (
              <fieldset key={row.field.id} className="flex min-w-0 flex-col gap-2 border-0 p-0">
                <legend className="mb-1 font-medium text-sm">{row.field.label}</legend>
                <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-2 @xl:grid-cols-[repeat(auto-fit,minmax(12rem,1fr))]">
                  {row.all
                    ? [...row.all].map(([key, item]) => {
                        const have = records.filter((record) =>
                          itemsOf(record.values[row.field.id]).some((one) => keyOf(one) === key),
                        );
                        return (
                          <label
                            key={key}
                            className="flex min-h-6 min-w-0 items-start gap-2 text-sm"
                          >
                            <input
                              type="checkbox"
                              className="mt-0.5 size-4 shrink-0 accent-primary"
                              checked={row.items.includes(key)}
                              onChange={(event) =>
                                pick(row.field.id, {
                                  items: event.target.checked
                                    ? [...row.items, key]
                                    : row.items.filter((one) => one !== key),
                                })
                              }
                            />
                            <span className="min-w-0">
                              {show(row.field, item)}
                              <span className="block text-muted-foreground text-xs">
                                {have.map((record) => record.label).join(", ")}
                              </span>
                            </span>
                          </label>
                        );
                      })
                    : records.map((record) => (
                        <label
                          key={record.id}
                          className="flex min-h-6 min-w-0 items-start gap-2 text-sm"
                        >
                          <input
                            type="radio"
                            name={`${id}${current.id}${row.field.id}`}
                            className="mt-0.5 size-4 shrink-0 accent-primary"
                            checked={
                              row.from === record.id && picks[row.field.id]?.mended === undefined
                            }
                            onChange={() => pick(row.field.id, { from: record.id })}
                          />
                          <span className="min-w-0">
                            <span className="block text-muted-foreground text-xs">
                              <bdi>{record.label}</bdi>
                            </span>
                            {show(
                              row.field,
                              record.values[row.field.id],
                              records
                                .map((one) => one.values[row.field.id])
                                .find(
                                  (one) =>
                                    !isEmpty(one) &&
                                    textOf(one) !== textOf(record.values[row.field.id]),
                                ),
                            )}
                          </span>
                        </label>
                      ))}
                </div>
                {row.field.edit && !row.all && (
                  <InlineEdit
                    key={`${of} ${row.field.id}`}
                    size="sm"
                    label={labels.mended(row.field.label)}
                    value={textOf(row.value)}
                    labels={editLabels}
                    onSave={(value) => pick(row.field.id, { from: row.from, mended: value })}
                  />
                )}
                <p className="text-muted-foreground text-xs">
                  {row.all
                    ? row.items.length === row.all.size
                      ? labels.all
                      : labels.chosen
                    : picks[row.field.id]
                      ? labels.chosen
                      : row.reason === "none"
                        ? labels.empty
                        : labels[row.reason]}
                </p>
              </fieldset>
            ))}
            <div className="flex flex-col gap-1 rounded-md bg-muted p-3 text-sm">
              <p className="font-medium">{labels.result}</p>
              <p>{labels.stays(kept.label)}</p>
              {others.map((record) => (
                <p key={record.id}>{labels.leads(record.label, kept.label)}</p>
              ))}
              {others.flatMap((record) =>
                record.linked.map((link) => (
                  <p suppressHydrationWarning key={`${record.id} ${link.label}`}>
                    {labels.moves(link.count, written.format(link.count), link.label)}
                  </p>
                )),
              )}
              {dropped.length > 0 && (
                <>
                  <p className="mt-1 font-medium">{labels.dropped}</p>
                  <ul>
                    {dropped.map(({ field, value }) => (
                      <li key={`${field.id} ${keyOf(value)}`}>
                        {field.label}: {show(field, value)}
                      </li>
                    ))}
                  </ul>
                </>
              )}
              <p className="text-muted-foreground">{labels.oldest}</p>
            </div>
            <div
              className="flex flex-wrap gap-2"
              // At the press too: in Safari a press on a button takes the focus to the page.
              onMouseDownCapture={hold}
              onClickCapture={hold}
            >
              <Button onClick={() => settle("merge")}>{labels.merge}</Button>
              <Button variant="outline" onClick={() => settle("apart")}>
                {labels.notSame}
              </Button>
            </div>
          </article>
        ) : (
          <div
            ref={empty}
            tabIndex={-1}
            className="rounded-lg border border-border focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring"
          >
            <EmptyState>
              <EmptyStateTitle render={<Below />}>{labels.none}</EmptyStateTitle>
              <EmptyStateDescription>{labels.noneText}</EmptyStateDescription>
            </EmptyState>
          </div>
        )}
        {region}
      </section>
    );
  },
);
