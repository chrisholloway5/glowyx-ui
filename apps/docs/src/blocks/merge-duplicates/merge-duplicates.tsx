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
  isPlainDate,
  Link,
  safeUrl,
  useAnnounce,
  useStableCallback,
} from "glowyx-ui";
import {
  type ComponentPropsWithoutRef,
  type FocusEvent,
  forwardRef,
  type MouseEvent,
  type ReactElement,
  type ReactNode,
  useEffect,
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
  timeZone as ourTimeZone,
  text,
} from "./merge-duplicates-data";
import { sampleActions } from "./merge-duplicates-sample";

/** Buttons don't react for so long after another pair has taken the place of one. */
const HOLD = 400;
/** After so long without an answer the page says that nobody knows. */
const PATIENCE = 30_000;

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
  /** Draws the links with your router's own: `({ href }) => <NextLink href={href} />`. */
  renderLink?: ((link: { href: string }) => ReactElement) | undefined;
  timeZone?: string | undefined;
  locale?: string | undefined;
}

type Choice = { from?: string; mended?: string; items?: readonly string[] };
type Reason = "only" | "same" | "lookSame" | "fuller" | "newer" | "differ" | "none";

/** What was chosen for a pair, as long as its records stay what they are. */
interface Chosen {
  fields: Readonly<Record<string, Choice>>;
  /** Of three, the one that isn't the same. */
  out?: string | undefined;
}

interface Done {
  pair: string;
  kind: "merge" | "apart";
  /** The record that the others went into, and the names of all. */
  label: string;
  name: string;
  seq: number;
  status: "sending" | "done" | "undoing" | "failed";
}

const isEmpty = (value: unknown) =>
  value === undefined ||
  value === null ||
  (typeof value === "string" && !value.trim()) ||
  (Array.isArray(value) && !value.length);
/** Another text for each value that isn't the same: 40 and "40", or two addresses. */
function keyOf(value: unknown): string {
  try {
    const plain = (_: string, one: unknown) => (typeof one === "bigint" ? `${one}n` : one);
    return JSON.stringify(value, plain) ?? "";
  } catch {
    // One that holds itself.
    return String(value);
  }
}
const isSame = (one: unknown, other: unknown) => keyOf(one) === keyOf(other);
const textOf = (value: unknown) => {
  if (isEmpty(value)) return "";
  if (Array.isArray(value)) return value.join(", ");
  return typeof value === "object" ? keyOf(value) : String(value);
};
/** What the eye makes of it: one blank for many, and nothing for a sign without a picture. */
const looksOf = (value: unknown) =>
  textOf(value)
    .normalize("NFKC")
    .replace(/\p{Cf}/gu, "")
    .replace(/\s+/g, " ")
    .trim();
const itemsOf = (value: unknown): unknown[] =>
  isEmpty(value) ? [] : Array.isArray(value) ? value : [value];

/** The records from the oldest on, or undefined where nobody knows which of them is older. */
function byAge(records: readonly DoubleRecord[]) {
  const dated = records.map((record) => ({ record, at: Date.parse(record.createdAt) }));
  const isKnown = new Set(dated.map(({ at }) => at)).size === records.length;
  if (!isKnown || dated.some(({ at }) => Number.isNaN(at))) return undefined;
  return dated.sort((a, b) => a.at - b.at).map(({ record }) => record);
}

/** Whether a text holds the other one as whole words: "Acme Ltd" holds "Acme", and "joann@" no "ann@". */
function holds(whole: string, part: string) {
  const [all, some] = [whole, part].map(
    (text) =>
      ` ${text
        .toLowerCase()
        .replace(/[\s,;()]+/g, " ")
        .trim()} `,
  );
  return !!all && !!some && all.includes(some);
}

/** Which record's value is taken for a field, and why. */
function chosenFirst(records: readonly DoubleRecord[], field: string) {
  const filled = records.filter((record) => !isEmpty(record.values[field]));
  const [first, ...rest] = filled;
  if (!first) return { from: records[0]?.id ?? "", reason: "none" as Reason };
  if (rest.length === 0) return { from: first.id, reason: "only" as Reason };
  const value = (record: DoubleRecord) => record.values[field];
  if (rest.every((record) => isSame(value(record), value(first)))) {
    return { from: first.id, reason: "same" as Reason };
  }
  const newest = byAge(filled)?.at(-1);
  if (rest.every((record) => looksOf(value(record)) === looksOf(value(first)))) {
    return { from: (newest ?? first).id, reason: "lookSame" as Reason };
  }
  const fuller = filled.find((record) =>
    filled.every((other) => holds(textOf(value(record)), textOf(value(other)))),
  );
  if (fuller) return { from: fuller.id, reason: "fuller" as Reason };
  return newest
    ? { from: newest.id, reason: "newer" as Reason }
    : { from: first.id, reason: "differ" as Reason };
}

/** Each value of a field, once. A list is one value where it is taken `whole`. */
function allOf(records: readonly DoubleRecord[], field: string, whole = false) {
  const found = new Map<string, unknown>();
  for (const { values } of records) {
    for (const item of whole ? [values[field]] : itemsOf(values[field]))
      found.set(keyOf(item), item);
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
      renderLink,
      timeZone = ourTimeZone,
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
    const madeOn = ({ createdAt }: DoubleRecord) => {
      const time = new Date(createdAt);
      if (Number.isNaN(time.getTime())) return createdAt;
      // A plain day is that day everywhere.
      const zone = isPlainDate(createdAt) ? "UTC" : timeZone;
      return time.toLocaleDateString(locale, { dateStyle: "medium", timeZone: zone });
    };
    const nameOf = (pair: DoublePair) => list.format(pair.records.map((record) => record.label));

    // ---- Which pair is looked at.

    /** The pairs that are settled here, each with the records that went into another one. */
    const [gone, setGone] = useState<ReadonlyMap<string, readonly string[]>>(new Map());
    const goneNow = useRef(gone);
    const change = useStableCallback((next: (all: Map<string, readonly string[]>) => void) => {
      const all = new Map(goneNow.current);
      next(all);
      goneNow.current = all;
      setGone(all);
    });
    const [done, setDone] = useState<Done | null>(null);
    const [refused, setRefused] = useState<Readonly<Record<string, string>>>({});
    /** With `pair`, it is about one that came back, and stands there once that is open. */
    const [notice, setNotice] = useState<{ text: string; pair?: string }>({ text: "" });
    /** Sent long ago, and nobody has answered: the names of the pairs, by the number of the try. */
    const [unanswered, setUnanswered] = useState<Readonly<Record<number, string>>>({});
    const [sampled, setSampled] = useState(false);
    const [putOff, setPutOff] = useState<readonly string[]>([]);
    // One alone has no double any more.
    const waiting = pairs.filter((pair) => !gone.has(pair.id) && pair.records.length > 1);
    // While the list is the old one, a record that has just gone into another still stands in other pairs.
    const merged = new Set(pairs.flatMap((pair) => gone.get(pair.id) ?? []));
    const isHeld = (pair: DoublePair) => pair.records.some((record) => merged.has(record.id));
    const held = waiting.filter(isHeld).length;
    const queue = waiting
      .filter((pair) => !isHeld(pair))
      .sort((a, b) => putOff.indexOf(a.id) - putOff.indexOf(b.id));
    // Right from the start: whoever sets it while the first is drawn gets other ids than the server on React 18.
    const [last, setLast] = useState({ id: queue[0]?.id ?? "", at: 0 });
    const current =
      queue.find((pair) => pair.id === last.id) ?? queue[Math.min(last.at, queue.length - 1)];
    const at = current ? queue.indexOf(current) : 0;
    if (current && (current.id !== last.id || at !== last.at)) setLast({ id: current.id, at });
    const signature = current ? keyOf(current.records) : "";

    // ---- What is chosen in it.

    // For each pair, so that one that comes back has what was chosen in it.
    const [picked, setPicked] = useState<Readonly<Record<string, Chosen>>>({});
    const of = `${current?.id} ${signature}`;
    const chosen = picked[of] ?? { fields: {} };
    const picks = chosen.fields;
    const pick = (field: string, value: Choice) =>
      setPicked((all) => ({
        ...all,
        [of]: { ...chosen, fields: { ...picks, [field]: value } },
      }));

    /** A text that is still being mended. What gets lost by it is said before anybody can merge. */
    const [typing, setTyping] = useState<{ of: string; field: string; text: string } | null>(null);

    const everyone = current?.records ?? [];
    const records = everyone.filter((record) => record.id !== chosen.out);
    const aged = byAge(records);
    const kept = aged?.[0] ?? records[0];
    const rows = fields.map((field) => {
      const own = picks[field.id];
      if (field.many) {
        const all = allOf(records, field.id);
        const items = own?.items ?? [...all.keys()];
        const values = [...all].filter(([key]) => items.includes(key)).map(([, value]) => value);
        return {
          ...{ field, all, items, value: values as unknown, saved: "" },
          ...{ from: "", reason: "none" as Reason },
        };
      }
      const first = chosenFirst(records, field.id);
      // The record that was chosen may be left out since.
      const record =
        records.find((one) => one.id === own?.from) ?? records.find((one) => one.id === first.from);
      const saved = own?.mended ?? record?.values[field.id];
      const isTyped = typing?.of === of && typing.field === field.id;
      const value = isTyped ? typing.text : saved;
      return {
        ...{ field, all: undefined, items: [], value, saved: textOf(saved) },
        ...{ from: record?.id ?? "", reason: first.reason },
      };
    });

    // ---- Sending, and taking back.

    const count = useRef(0);
    const latest = useRef(new Map<string, number>());
    const sending = useRef(new Map<string, Promise<boolean>>());
    const { announce, region } = useAnnounce();
    const failedMessage = (result: { ok: boolean; message?: string | undefined } | undefined) =>
      result && !result.ok ? (result.message ?? labels.failed) : "";

    const root = useRef<HTMLElement | null>(null);
    const send = useStableCallback(async (pair: DoublePair, seq: number, job: () => unknown) => {
      let why: string;
      const patience = setTimeout(() => {
        setUnanswered((all) => ({ ...all, [seq]: nameOf(pair) }));
        announce(labels.noAnswer(nameOf(pair)));
      }, PATIENCE);
      try {
        why = failedMessage((await job()) as { ok: boolean; message?: string } | undefined);
        if (!why && !actions) setSampled(true);
      } catch {
        why = labels.failed;
      }
      clearTimeout(patience);
      setUnanswered((all) =>
        Object.fromEntries(Object.entries(all).filter(([one]) => one !== String(seq))),
      );
      // An answer to an older try takes back nothing.
      if (latest.current.get(pair.id) !== seq) return !why;
      if (!why) {
        setDone((now) =>
          now?.seq === seq && now.status === "sending" ? { ...now, status: "done" } : now,
        );
        return true;
      }
      change((all) => all.delete(pair.id));
      setDone((now) => (now?.seq === seq ? null : now));
      const message = labels.refused(nameOf(pair), why);
      setRefused((all) => ({ ...all, [pair.id]: message }));
      setNotice({ text: message, pair: pair.id });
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
      // An emptied field is said too, or your server would keep what stands there.
      const values = Object.fromEntries(
        rows.map((row) => [row.field.id, isEmpty(row.value) ? (row.all ? [] : null) : row.value]),
      );
      const went = records.filter((record) => record !== kept).map((record) => record.id);
      change((all) => all.set(pair.id, kind === "merge" ? went : []));
      setDone({
        pair: pair.id,
        kind,
        label: kept.label,
        name: nameOf(pair),
        seq,
        status: "sending",
      });
      setRefused((all) => Object.fromEntries(Object.entries(all).filter(([id]) => id !== pair.id)));
      setNotice({ text: "" });
      toNext.current = true;
      const left = written.format(queue.length - 1);
      announce((kind === "merge" ? labels.merged : labels.apart)(queue.length - 1, left));
      const job =
        kind === "merge"
          ? () => server.merge({ pair: pair.id, keep: kept.id, values, records })
          : () => server.notSame(pair.id);
      sending.current.set(pair.id, send(pair, seq, job));
    };

    const later = () => {
      const next = current && (queue[at + 1] ?? queue[0]);
      if (!next || next === current) return;
      setPutOff((all) => [...all.filter((one) => one !== current.id), current.id]);
      setLast({ id: next.id, at });
      toNext.current = true;
    };

    // One that was settled and has been away is a new question when it comes again.
    const away = useRef(new Set<string>());
    useEffect(() => {
      const there = new Set(pairs.map((pair) => pair.id));
      for (const pair of goneNow.current.keys()) {
        if (!there.has(pair)) away.current.add(pair);
        else if (away.current.delete(pair)) change((all) => all.delete(pair));
      }
    }, [pairs, change]);

    const undoButton = useRef<HTMLButtonElement>(null);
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
      change((all) => all.delete(last.pair));
      setDone((now) => (now?.seq === last.seq ? null : now));
      // Whoever has gone on to the next one meanwhile stays there.
      const { activeElement } = document;
      const isBusy =
        activeElement !== undoButton.current && !!root.current?.contains(activeElement);
      if (isBusy || count.current !== last.seq) {
        const words = labels.undoneOne(last.name);
        setNotice({ text: words });
        announce(words);
        return;
      }
      setLast({ id: last.pair, at: 0 });
      toNext.current = true;
      announce(labels.undone);
    };

    // ---- What somebody else does, and the focus.

    const heading = useRef<HTMLHeadingElement>(null);
    const empty = useRef<HTMLDivElement>(null);
    /** What has the focus here. */
    const focused = useRef<Element | null>(null);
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
          setNotice({ text: labels.changed });
          announce(labels.changed);
        } else if (!isOurs && !pairs.some((pair) => pair.id === was.id)) {
          setNotice({ text: labels.settled });
          announce(labels.settled);
        }
      }
      const { activeElement, body } = document;
      const isLost =
        !!focused.current &&
        !focused.current.isConnected &&
        (!activeElement || activeElement === body);
      const wanted = toNext.current && was?.id !== current?.id;
      // It is for this one time, or a pair that somebody else settles later would count as ours.
      toNext.current = false;
      if (wanted || isLost) (heading.current ?? empty.current)?.focus();
    });

    const hold = (event: MouseEvent) => {
      if (Date.now() - changedAt.current >= HOLD && event.detail < 2) return;
      event.preventDefault();
      event.stopPropagation();
    };
    const focusIn = (event: FocusEvent<HTMLElement>) => {
      onFocus?.(event);
      focused.current = event.target;
    };
    const focusOut = (event: FocusEvent<HTMLElement>) => {
      onBlur?.(event);
      // The window was left, and not what is in it.
      if (document.activeElement === event.target) return;
      // A press elsewhere lets the focus go, also from a field that closes by it.
      focused.current = null;
      // The second half of a double press may land beside the buttons. The title keeps the focus.
      if (!event.relatedTarget && Date.now() - changedAt.current < HOLD) {
        (heading.current ?? empty.current)?.focus();
      }
    };

    const nameView = ({ label, href }: DoubleRecord) => {
      // The address comes with the data: one that runs a script is no link.
      const to = safeUrl(href)?.href;
      const name = <bdi>{label}</bdi>;
      return to ? (
        <Link href={to} render={renderLink?.({ href: to })}>
          {name}
        </Link>
      ) : (
        name
      );
    };
    const show = (field: DoubleField, value: unknown, other?: unknown) => {
      if (isEmpty(value)) return <span className="text-muted-foreground">{labels.empty}</span>;
      if (field.render) return field.render(value);
      return <Difference value={textOf(value)} other={textOf(other)} word={labels.differs} />;
    };
    const dropped = rows.flatMap((row) => {
      // Each once, and the one that was mended too.
      const lost = [...(row.all ?? allOf(records, row.field.id, true))].filter(([key, value]) =>
        row.all ? !row.items.includes(key) : !isEmpty(value) && !isSame(value, row.value),
      );
      return lost.map(([key, value]) => ({
        field: row.field,
        key: `${row.field.id} ${key}`,
        value,
        // Beside what is kept, the mark shows what goes.
        other: row.all ? undefined : row.value,
      }));
    });
    /** What nobody here asks about. */
    const unseen = [
      ...new Set(
        records.flatMap((record) =>
          Object.keys(record.values).filter(
            (name) => !isEmpty(record.values[name]) && !fields.some((field) => field.id === name),
          ),
        ),
      ),
    ];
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
                    : done.status === "sending"
                      ? done.kind === "apart"
                        ? labels.marking
                        : labels.merging
                      : done.kind === "apart"
                        ? labels.didApart
                        : labels.didMerge(done.label)}
              </span>
              <Button
                ref={undoButton}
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
          {notice.text !== "" && !(notice.pair && notice.pair === current?.id) && (
            <div className="flex flex-wrap items-center gap-2">
              <span>{notice.text}</span>
              <Button size="sm" variant="ghost" onClick={() => setNotice({ text: "" })}>
                {labels.dismiss}
              </Button>
            </div>
          )}
          {Object.entries(unanswered).map(([seq, name]) => (
            <p key={seq}>{labels.noAnswer(name)}</p>
          ))}
          {held > 0 && (
            <p suppressHydrationWarning className="text-muted-foreground">
              {labels.held(held, written.format(held))}
            </p>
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
              <bdi suppressHydrationWarning>{nameOf(current)}</bdi>
            </Below>
            {refused[current.id] !== undefined && (
              <p className="text-destructive text-sm">{refused[current.id]}</p>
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
              {everyone.map((record) => (
                <li key={record.id} className="min-w-0">
                  <span className="font-medium text-foreground">{nameView(record)}</span>
                  <span className="block" suppressHydrationWarning>
                    {labels.made(madeOn(record))}
                  </span>
                  <span className="block">
                    {record.id === chosen.out
                      ? labels.isOut
                      : record.id === kept.id
                        ? labels.keeps
                        : labels.goes}
                  </span>
                  {everyone.length > 2 && (chosen.out ?? record.id) === record.id && (
                    <Button
                      size="sm"
                      variant="outline"
                      className="mt-1"
                      aria-label={(chosen.out ? labels.takeInOne : labels.leaveOutOne)(
                        record.label,
                      )}
                      onClick={() =>
                        setPicked((all) => ({
                          ...all,
                          [of]: { ...chosen, out: chosen.out ? undefined : record.id },
                        }))
                      }
                    >
                      {chosen.out ? labels.takeIn : labels.leaveOut}
                    </Button>
                  )}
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
                                    !isEmpty(one) && !isSame(one, record.values[row.field.id]),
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
                    value={row.saved}
                    labels={editLabels}
                    onInput={(event) => {
                      const { value } = event.target as HTMLTextAreaElement;
                      setTyping({ of, field: row.field.id, text: value });
                    }}
                    onEditingChange={(isOpen) => {
                      if (!isOpen) setTyping(null);
                    }}
                    onSave={(value) => pick(row.field.id, { from: row.from, mended: value })}
                  />
                )}
                <p className="text-muted-foreground text-xs">
                  {row.all
                    ? row.all.size === 0
                      ? labels.empty
                      : row.items.length === row.all.size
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
              {everyone
                .filter((record) => record.id === chosen.out)
                .map((record) => (
                  <p key={record.id}>{labels.staysOut(record.label)}</p>
                ))}
              {others.flatMap((record) =>
                record.linked
                  .filter((link) => link.count > 0)
                  .map((link) => (
                    <p suppressHydrationWarning key={`${record.id} ${link.label}`}>
                      {labels.moves(link.label, written.format(link.count))}
                    </p>
                  )),
              )}
              {dropped.length > 0 && (
                <>
                  <p className="mt-1 font-medium">{labels.dropped}</p>
                  <ul>
                    {dropped.map(({ field, key, value, other }) => (
                      <li key={key}>
                        {field.label}: {show(field, value, other)}
                      </li>
                    ))}
                  </ul>
                </>
              )}
              {unseen.length > 0 && <p className="mt-1">{labels.unseen(list.format(unseen))}</p>}
              <p className="text-muted-foreground">{aged ? labels.oldest : labels.first}</p>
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
              {queue.length > 1 && (
                <Button variant="ghost" onClick={later}>
                  {labels.later}
                </Button>
              )}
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
