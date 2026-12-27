"use client";

import { cn } from "cn";
import {
  type AddressSearch,
  Alert,
  AlertDescription,
  addressField,
  Button,
  Checkbox,
  DecisionBox,
  type DecisionBoxLabels,
  DescriptionList,
  daysBetween,
  EmptyState,
  EmptyStateDescription,
  EmptyStateTitle,
  FileItem,
  type FileItemLabels,
  formatMoney,
  isEditable,
  Link,
  matchesHotkey,
  safeUrl,
  sumMoney,
  toWallTime,
  useAddressState,
  useAnnounce,
  useNow,
  useStableCallback,
} from "glowyx-ui";
import { CheckIcon, TriangleAlertIcon } from "lucide-react";
import {
  type ComponentPropsWithoutRef,
  type FocusEvent,
  forwardRef,
  type KeyboardEvent,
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
  type ApprovalActions,
  type ApprovalDetails,
  type ApprovalItem,
  type Decision,
  currency as ourCurrency,
  decisionLabels as ourDecisionLabels,
  fileLabels as ourFileLabels,
  items as ourItems,
  labels as ourLabels,
  locale as ourLocale,
  now as ourNow,
  timeZone as ourTimeZone,
  text,
} from "./approval-queue-data";
import { sampleActions } from "./approval-queue-sample";

/** Buttons don't react for so long after another thing has taken the place of one. */
const HOLD = 400;
const YEAR = 366 * 86_400_000;
/** After somebody's words went with a thing, letters are no shortcuts until there was a pause. */
const QUIET = 1000;
/** After so long without an answer the page says that nobody knows. */
const PATIENCE = 30_000;

export interface ApprovalQueueProps
  extends Omit<ComponentPropsWithoutRef<"section">, "title" | "defaultValue"> {
  title?: ReactNode;
  /** What waits. One with `decided`, or left out, was decided elsewhere. */
  items?: readonly ApprovalItem[] | undefined;
  /** Loads facts, rules and files of one. The next one is loaded ahead. Default none. */
  load?: ((id: string, signal: AbortSignal) => Promise<ApprovalDetails>) | undefined;
  /** Your server. Without it the section shows a sample that sends nothing. */
  actions?: ApprovalActions | undefined;
  /** The id of the open one. Default: from the address, or the first. */
  value?: string | undefined;
  /** The open one at the start, where the address says none. Default `""`. */
  defaultValue?: string | undefined;
  onValueChange?: ((id: string) => void) | undefined;
  /** Milliseconds in which a decision can be taken back before it is sent. Default 5000. */
  undoFor?: number | undefined;
  /** A approves, R refuses, S skips. Default false. */
  keys?: boolean | undefined;
  /** Stands before the name in the address. Default `""`. */
  prefix?: string | undefined;
  /** The query of the page's address as your server has it: the page's `searchParams`. */
  address?: AddressSearch | undefined;
  /** Writes the address in place of `window.history`, for a router that keeps a state of its own. */
  navigate?: ((search: string, history: "replace" | "push") => void) | undefined;
  /** Draws the links with your router's own: `({ href }) => <NextLink href={href} />`. */
  renderLink?: ((link: { href: string }) => ReactElement) | undefined;
  now?: string | number | Date | undefined;
  currency?: string | undefined;
  timeZone?: string | undefined;
  /** The level of the title. Default 2. */
  headingLevel?: 1 | 2 | 3 | undefined;
  labels?: Partial<typeof ourLabels> | undefined;
  decisionLabels?: Partial<DecisionBoxLabels> | undefined;
  fileLabels?: Partial<FileItemLabels> | undefined;
  locale?: string | undefined;
}

interface Batch {
  items: readonly ApprovalItem[];
  decision: Decision;
  note: string;
}

type Details = Readonly<Record<string, ApprovalDetails | "failed">>;

/**
 * The thing as somebody reads it. With another time, amount or fact it is another question, and what was
 * chosen, typed or decided for the older one doesn't hold for it. The address of a file may change each time.
 */
const keyOf = ({ id, at, title, by, amount, facts, rules, files }: ApprovalItem) =>
  JSON.stringify([
    ...[id, at, title, by, amount, facts, rules],
    files?.map(({ name, bytes }) => [name, bytes]),
  ]);

/** How many rules it breaks, or undefined where nobody knows yet. */
function brokenIn(item: ApprovalItem, details: ApprovalDetails | undefined, loads: boolean) {
  const rules = details?.rules ?? item.rules;
  if (item.broken !== undefined) return item.broken;
  if (rules) return rules.filter((rule) => !rule.isMet).length;
  return loads && !details ? undefined : 0;
}

/** Things that wait for a decision, one after another: read, approve or send back. */
export const ApprovalQueue = forwardRef<HTMLElement, ApprovalQueueProps>(function ApprovalQueue(
  {
    title = text.title,
    items = ourItems,
    load,
    actions,
    value,
    defaultValue = "",
    onValueChange,
    undoFor = 5_000,
    keys = false,
    prefix,
    address: given,
    navigate,
    renderLink,
    now: ownNow,
    currency = ourCurrency,
    timeZone = ourTimeZone,
    headingLevel = 2,
    labels: ownLabels,
    decisionLabels = ourDecisionLabels,
    fileLabels = ourFileLabels,
    locale = ourLocale,
    className,
    onFocus,
    onBlur,
    onKeyDown,
    ...props
  },
  forwardedRef,
) {
  const labels = { ...ourLabels, ...ownLabels };
  const id = useId();
  const Heading = `h${headingLevel}` as "h2";
  const Below = `h${headingLevel + 1}` as "h3";
  const Under = `h${headingLevel + 2}` as "h4";
  const written = new Intl.NumberFormat(locale);
  const moment = new Intl.DateTimeFormat(locale, {
    day: "numeric",
    month: "long",
    hour: "2-digit",
    minute: "2-digit",
    timeZone,
  });
  // The sample stands still on its day.
  const isSample = items === ourItems;
  const now = useNow({
    every: "hour",
    now: ownNow ?? (isSample ? ourNow : undefined),
    paused: isSample,
  });

  // ---- What waits.

  const [pending, setPendingState] = useState<Batch | null>(null);
  const waiting = useRef<Batch | null>(null);
  /** Whether somebody is on Undo. The button goes without telling, so another decision begins without it. */
  const [isResting, setResting] = useState(false);
  const setPending = (batch: Batch | null) => {
    waiting.current = batch;
    setPendingState(batch);
    setResting(false);
  };
  // All of these go by `keyOf`, so that they end with the question they are about.
  /** Sent, or on the way. */
  const [sent, setSent] = useState<ReadonlySet<string>>(new Set());
  /** What I have decided, so that it is not taken for somebody else's. */
  const mine = useRef(new Set<string>());
  const [refused, setRefused] = useState<Readonly<Record<string, { why: string; note: string }>>>(
    {},
  );
  const [selected, setSelected] = useState<readonly string[]>([]);
  /** Sent long ago, and nobody has answered. */
  const [unanswered, setUnanswered] = useState<readonly Batch[]>([]);
  /** By id: whoever puts a thing off does so for its next question too. */
  const [skipped, setSkipped] = useState<readonly string[]>([]);
  const [notice, setNotice] = useState("");
  const [sampled, setSampled] = useState(false);

  const held = new Set(pending?.items.map((item) => item.id));
  const queue = items
    .filter((item) => !item.decided && !held.has(item.id) && !sent.has(keyOf(item)))
    .sort((a, b) => skipped.indexOf(a.id) - skipped.indexOf(b.id));

  // ---- The open one.

  const [address, setAddress] = useAddressState(
    { open: addressField.text(defaultValue) },
    { prefix, initial: given, navigate },
  );
  const wanted = value ?? address.open;
  /** The one that was drawn, and where it stood: what takes its place when it has gone. */
  const [last, setLast] = useState(() => {
    // Right from the start: whoever sets it while the first is drawn gets other ids than the server on React 18.
    const start = Math.max(
      0,
      queue.findIndex((item) => item.id === wanted),
    );
    return { id: queue[start]?.id ?? "", at: start };
  });
  const target = wanted || last.id;
  const current =
    queue.find((item) => item.id === target) ?? queue[Math.min(last.at, queue.length - 1)];
  const at = current ? queue.indexOf(current) : 0;
  if (current && (current.id !== last.id || at !== last.at)) setLast({ id: current.id, at });
  const currentId = current?.id;
  const currentKey = current && keyOf(current);

  const open = useStableCallback((next: string) => {
    setLast({
      id: next,
      at: Math.max(
        0,
        queue.findIndex((item) => item.id === next),
      ),
    });
    onValueChange?.(next);
    setAddress({ open: next });
  });
  // What was asked for has gone: the address says what is there now.
  useEffect(() => {
    if (wanted && currentId && currentId !== wanted) open(currentId);
  }, [wanted, currentId, open]);

  // ---- Focus and holding back.

  const root = useRef<HTMLElement | null>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const none = useRef<HTMLDivElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const inside = useRef(false);
  const inField = useRef(false);
  const changedAt = useRef(0);
  const quietUntil = useRef(0);
  const shown = useRef<ApprovalItem | null>(null);
  const { announce, region } = useAnnounce();

  // eslint-disable-next-line react-hooks/exhaustive-deps -- it ends by itself: said once for each record that goes
  useLayoutEffect(() => {
    const was = shown.current;
    shown.current = current ?? null;
    if (was && keyOf(was) !== currentKey) {
      changedAt.current = Date.now();
      const now = items.find((item) => item.id === was.id);
      const isChanged = was.id === currentId;
      if (isChanged || (!mine.current.has(keyOf(was)) && (!now || now.decided))) {
        const why = isChanged
          ? labels.changed(was.title)
          : now?.decided
            ? labels.decidedBy(now.decided.by, now.decided.decision, was.title)
            : labels.left1(was.title);
        setNotice(why);
        announce(why);
        if (inField.current) quietUntil.current = Date.now() + QUIET;
      }
    }
    // What had the focus has gone: to the one that is here now.
    const { activeElement, body } = document;
    if (inside.current && (!activeElement || activeElement === body)) {
      inField.current = false;
      (heading.current ?? none.current)?.focus();
    }
  });

  // ---- Sending.

  const several = (count: number) => labels.several(count, written.format(count));
  const nameOf = ({ items: batch }: Batch) =>
    batch.length === 1 ? (batch[0]?.title ?? "") : several(batch.length);
  const send = useStableCallback(async (whole: Batch) => {
    const { items: batch, decision, note } = whole;
    const ids = batch.map((item) => item.id);
    let why: Record<string, string> = {};
    const patience = setTimeout(() => {
      setUnanswered((all) => [...all, whole]);
      announce(labels.noAnswer(nameOf(whole)));
    }, PATIENCE);
    try {
      const result = await (actions ?? sampleActions).decide({ ids, decision, note, seen: batch });
      if (result && !result.ok) {
        for (const one of ids) why[one] = result.errors?.[one] ?? result.message ?? labels.failed;
      } else {
        why = Object.fromEntries(
          Object.entries(result?.data ?? {}).filter(([one]) => ids.includes(one)),
        );
        if (!actions) setSampled(true);
      }
    } catch {
      for (const one of ids) why[one] = labels.failed;
    }
    clearTimeout(patience);
    setUnanswered((all) => all.filter((one) => one !== whole));
    const back = batch.filter((item) => item.id in why);
    if (back.length === 0) return;
    const keys = back.map(keyOf);
    for (const key of keys) mine.current.delete(key);
    setSent((all) => new Set([...all].filter((key) => !keys.includes(key))));
    setRefused((all) => ({
      ...all,
      ...Object.fromEntries(
        back.map((item) => [keyOf(item), { why: why[item.id] ?? "", note }] as const),
      ),
    }));
    announce(back.map((item) => labels.refused(item.title, why[item.id] ?? "")).join(" "));
  });

  const flush = useStableCallback(() => {
    const batch = waiting.current;
    if (!batch) return;
    setPending(null);
    setSent((all) => new Set([...all, ...batch.items.map(keyOf)]));
    void send(batch);
  });

  const decide = (batch: readonly ApprovalItem[], decision: Decision, note: string) => {
    flush();
    const keys = batch.map(keyOf);
    for (const key of keys) mine.current.add(key);
    setPending({ items: batch, decision, note });
    setSelected((all) => all.filter((key) => !keys.includes(key)));
    setRefused((all) =>
      Object.fromEntries(Object.entries(all).filter(([key]) => !keys.includes(key))),
    );
    setNotice("");
    const left = queue.filter((item) => !keys.includes(keyOf(item))).length;
    announce(labels.saidLeft(decision, left, written.format(left)));
  };

  const undo = () => {
    const batch = waiting.current;
    if (!batch) return;
    for (const item of batch.items) mine.current.delete(keyOf(item));
    setPending(null);
    const [first, ...rest] = batch.items;
    if (!first) return;
    open(first.id);
    announce(
      rest.length > 0 ? labels.undoneMany(several(rest.length + 1)) : labels.undone(first.title),
    );
  };

  // Somebody else was faster, or it is another thing by now: what waits is not sent for it.
  // eslint-disable-next-line react-hooks/exhaustive-deps -- it ends by itself: what it drops no longer waits
  useEffect(() => {
    const batch = waiting.current;
    if (!batch) return;
    const waits = (one: ApprovalItem) => items.find((item) => item.id === one.id && !item.decided);
    const stays = batch.items.filter((one) => {
      const now = waits(one);
      return now && keyOf(now) === keyOf(one);
    });
    if (stays.length === batch.items.length) return;
    const lost = batch.items.filter((one) => !stays.includes(one));
    for (const one of lost) mine.current.delete(keyOf(one));
    setPending(stays.length > 0 ? { ...batch, items: stays } : null);
    const why = lost
      .map((one) => (waits(one) ? labels.changedUnsent(one.title) : labels.gone(one.title)))
      .join(" ");
    setNotice(why);
    announce(why);
  });

  useEffect(() => {
    if (!pending || isResting) return;
    const timer = setTimeout(flush, undoFor);
    return () => clearTimeout(timer);
  }, [pending, isResting, undoFor, flush]);
  useEffect(() => {
    const onHidden = () => {
      if (document.visibilityState === "hidden") flush();
    };
    document.addEventListener("visibilitychange", onHidden);
    window.addEventListener("pagehide", flush);
    return () => {
      document.removeEventListener("visibilitychange", onHidden);
      window.removeEventListener("pagehide", flush);
      flush();
    };
  }, [flush]);

  // ---- Loading.

  const [loaded, setLoaded] = useState<Details>({});
  const loading = useRef(new Map<string, AbortController>());
  const fetchDetails = useStableCallback((item: ApprovalItem) => {
    const key = keyOf(item);
    if (!load || loaded[key] !== undefined || loading.current.has(key)) return;
    const stop = new AbortController();
    loading.current.set(key, stop);
    // One that throws at once is refused like any other, and doesn't take the page away.
    new Promise<ApprovalDetails>((resolve) => resolve(load(item.id, stop.signal))).then(
      (details) => {
        if (stop.signal.aborted) return;
        loading.current.delete(key);
        setLoaded((all) => ({ ...all, [key]: details }));
      },
      () => {
        if (stop.signal.aborted) return;
        loading.current.delete(key);
        setLoaded((all) => ({ ...all, [key]: "failed" }));
      },
    );
  });
  const after = queue[at + 1];
  const afterKey = after && keyOf(after);
  const isMissing = currentKey !== undefined && loaded[currentKey] === undefined;
  // Asked for again when one that failed is to be tried once more.
  const fetchAhead = useStableCallback((keys: readonly unknown[]) => {
    for (const item of queue) if (keys.includes(keyOf(item))) fetchDetails(item);
  });
  useEffect(() => {
    fetchAhead([currentKey, afterKey, isMissing]);
  }, [currentKey, afterKey, isMissing, fetchAhead]);
  useEffect(() => {
    const under = loading.current;
    return () => {
      for (const stop of under.values()) stop.abort();
      // React's strict mode goes on with the same component, which has to ask again.
      under.clear();
    };
  }, []);

  const detailsOf = (item: ApprovalItem) => {
    const found = loaded[keyOf(item)];
    return found === "failed" ? undefined : found;
  };
  const eligible = queue.filter((item) => brokenIn(item, detailsOf(item), !!load) === 0);
  const picked = eligible.filter((item) => selected.includes(keyOf(item)));

  // The address comes with the data: one that runs a script is no link.
  const page = safeUrl(current?.href)?.href;

  // ---- Presses and keys.

  const skip = () => {
    if (!current || queue.length < 2) return;
    setSkipped((all) => [...all.filter((one) => one !== current.id), current.id]);
    const next = queue[at + 1] ?? queue[0];
    if (next) open(next.id);
  };

  const hold = (event: MouseEvent) => {
    // The second half of a slow double press too. In a field it marks a word.
    const isSecond = event.detail > 1 && !!(event.target as Element).closest("button");
    if (Date.now() - changedAt.current >= HOLD && !isSecond) return;
    event.preventDefault();
    event.stopPropagation();
  };

  const onKeys = (event: KeyboardEvent<HTMLElement>) => {
    onKeyDown?.(event);
    if (!keys || event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey) return;
    if (isEditable(event.target as Element)) return;
    const time = Date.now();
    if (time < quietUntil.current) {
      quietUntil.current = time + QUIET;
      return;
    }
    if (event.repeat || time - changedAt.current < HOLD) return;
    const press = (decision: string) =>
      box.current
        ?.querySelector<HTMLButtonElement>(`button[data-decision=${decision}]:not([data-send])`)
        ?.click();
    const native = event.nativeEvent;
    if (matchesHotkey(native, "a")) press("yes");
    else if (matchesHotkey(native, "r")) press("no");
    else if (matchesHotkey(native, "s")) skip();
    else return;
    event.preventDefault();
  };

  const focusIn = (event: FocusEvent<HTMLElement>) => {
    onFocus?.(event);
    inside.current = true;
    inField.current = isEditable(event.target);
  };
  const focusOut = (event: FocusEvent<HTMLElement>) => {
    onBlur?.(event);
    // The window was left, and not what is in it.
    if (document.activeElement === event.target) return;
    const next = event.relatedTarget;
    inside.current = !!next && !!root.current?.contains(next);
    // The second half of a double press may land beside the buttons. The title keeps the focus.
    if (!next && Date.now() - changedAt.current < HOLD) (heading.current ?? none.current)?.focus();
  };

  const age = (item: ApprovalItem) => {
    const asked = Date.parse(item.at);
    // Of a day that isn't one, or has a slip in its year, nothing is said.
    if (now === null || !(asked > 0 && asked < now + YEAR)) return null;
    // By the calendar: yesterday evening is a day ago this morning.
    const dayOf = (time: number) =>
      toWallTime(time, timeZone).slice(0, 10) as `${number}-${number}-${number}`;
    const days = Math.max(0, daysBetween(dayOf(asked), dayOf(now)));
    return labels.days(days, written.format(days));
  };
  const money = (amount: number) => formatMoney(amount, { locale, currency });
  const dated = (item: ApprovalItem) => {
    const time = new Date(item.at);
    return Number.isNaN(time.getTime()) ? item.at : moment.format(time);
  };

  const details = current && detailsOf(current);
  const failed = currentKey !== undefined && loaded[currentKey] === "failed";
  const isLoading = !!load && !details;
  const facts = details?.facts ?? current?.facts ?? [];
  const rules = details?.rules ?? current?.rules ?? [];
  const files = details?.files ?? current?.files ?? [];
  const isBack = currentKey === undefined ? undefined : refused[currentKey];
  const titleId = `${id}title`;

  return (
    <section
      aria-labelledby={titleId}
      {...props}
      ref={(element) => {
        root.current = element;
        if (typeof forwardedRef === "function") forwardedRef(element);
        else if (forwardedRef) forwardedRef.current = element;
      }}
      className={cn(
        "@container flex w-full min-w-0 flex-col gap-4 p-4 text-foreground wrap-anywhere @2xl:p-6",
        className,
      )}
      onFocus={focusIn}
      onBlur={focusOut}
      onKeyDown={onKeys}
    >
      <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
        <Heading id={titleId} className="font-semibold text-xl">
          {title}
        </Heading>
        <p suppressHydrationWarning className="text-muted-foreground text-sm tabular-nums">
          {labels.left(queue.length, written.format(queue.length))}
        </p>
      </div>
      <div className="grid min-w-0 gap-4 @2xl:grid-cols-[minmax(0,18rem)_minmax(0,1fr)]">
        <nav aria-label={labels.queue} className="min-w-0">
          <ul className="flex max-h-64 flex-col gap-1 overflow-y-auto p-1 @2xl:max-h-none">
            {queue.map((item) => {
              const broken = brokenIn(item, detailsOf(item), !!load);
              const key = keyOf(item);
              return (
                <li key={item.id} className="flex min-w-0 items-start gap-2">
                  <span className="mt-3 flex size-6 shrink-0 items-center justify-center">
                    {broken === 0 && (
                      <Checkbox
                        aria-label={labels.select(item.title)}
                        checked={selected.includes(key)}
                        onCheckedChange={(checked) =>
                          setSelected((all) =>
                            checked ? [...all, key] : all.filter((one) => one !== key),
                          )
                        }
                      />
                    )}
                  </span>
                  <button
                    type="button"
                    aria-current={item.id === currentId ? "true" : undefined}
                    className="flex min-h-10 min-w-0 flex-1 flex-col items-start gap-0.5 rounded-md border border-transparent p-2 text-start text-sm hover:bg-muted focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring aria-[current=true]:border-border aria-[current=true]:bg-muted forced-colors:aria-[current=true]:border-[Highlight] forced-colors:aria-[current=true]:border-s-8"
                    onClick={() => open(item.id)}
                  >
                    <bdi className="font-medium">{item.title}</bdi>{" "}
                    <span suppressHydrationWarning className="text-muted-foreground">
                      <bdi>{labels.asked(item.by)}</bdi>
                      {item.amount !== undefined && <> · {money(item.amount)}</>}
                    </span>{" "}
                    <span className="text-muted-foreground" suppressHydrationWarning>
                      {age(item)}
                      {skipped.includes(item.id) && <> · {labels.skipped}</>}
                      {refused[key] && <> · {labels.refusedShort}</>}
                    </span>{" "}
                    {!!broken && (
                      <span suppressHydrationWarning className="flex items-center gap-1">
                        <TriangleAlertIcon aria-hidden="true" className="size-3.5 shrink-0" />
                        {labels.broken(broken, written.format(broken))}
                      </span>
                    )}
                  </button>
                </li>
              );
            })}
          </ul>
          {picked.length > 0 && (
            <div
              data-slot="approval-queue-several"
              className="mt-2 flex flex-wrap items-center gap-2 rounded-md border border-border p-2"
              // At the press too: in Safari a press on a button takes the focus to the page.
              onMouseDownCapture={hold}
              onClickCapture={hold}
            >
              <p suppressHydrationWarning className="text-sm tabular-nums">
                {labels.selected(picked.length, written.format(picked.length))}
                {picked.some((item) => item.amount !== undefined) && (
                  <>
                    {" · "}
                    {money(
                      Number(
                        sumMoney(
                          picked.map((item) => item.amount ?? 0),
                          currency,
                        ),
                      ),
                    )}
                  </>
                )}
              </p>
              <Button
                suppressHydrationWarning
                size="sm"
                onClick={(event) => {
                  if (event.detail < 2) decide(picked, "yes", "");
                }}
              >
                {labels.approveAll(picked.length, written.format(picked.length))}
              </Button>
            </div>
          )}
        </nav>
        <div className="flex min-w-0 flex-col gap-3">
          <div
            data-slot="approval-queue-status"
            className="flex min-h-9 flex-col justify-center gap-2"
          >
            {pending && (
              <div className="flex flex-wrap items-center gap-2 text-sm">
                <span>
                  {pending.items.length > 1
                    ? labels.doneMany(pending.items.length, written.format(pending.items.length))
                    : labels.done(pending.decision, pending.items[0]?.title ?? "")}
                </span>
                <Button
                  size="sm"
                  variant="outline"
                  // It waits as long as somebody is on the button.
                  onFocus={() => setResting(true)}
                  onBlur={() => setResting(false)}
                  onPointerEnter={() => setResting(true)}
                  onPointerLeave={(event) =>
                    setResting(event.currentTarget === document.activeElement)
                  }
                  onClick={undo}
                >
                  {labels.undo}
                </Button>
              </div>
            )}
            {notice !== "" && (
              <div className="flex flex-wrap items-center gap-2 text-sm">
                <span>{notice}</span>
                <Button size="sm" variant="ghost" onClick={() => setNotice("")}>
                  {labels.dismiss}
                </Button>
              </div>
            )}
            {unanswered.map((batch) => (
              <p key={batch.items.map(keyOf).join()} className="text-sm">
                {labels.noAnswer(nameOf(batch))}
              </p>
            ))}
            {sampled && !actions && !pending && (
              <p className="text-muted-foreground text-sm">{labels.sampleNote}</p>
            )}
          </div>
          {current ? (
            <article
              key={currentKey}
              aria-labelledby={`${id}item`}
              className="flex min-w-0 flex-col gap-4 rounded-lg border border-border bg-card p-4 text-card-foreground"
            >
              <div className="flex flex-col gap-1">
                <Below
                  ref={heading}
                  id={`${id}item`}
                  tabIndex={-1}
                  className="rounded-sm font-semibold text-lg focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring"
                >
                  <bdi>{current.title}</bdi>
                </Below>
                <p suppressHydrationWarning className="text-muted-foreground text-sm">
                  <bdi>{labels.asked(current.by)}</bdi> · {labels.askedAt(dated(current))}
                </p>
                {page && (
                  <p className="text-sm">
                    <Link href={page} render={renderLink?.({ href: page })}>
                      {labels.whole}
                    </Link>
                  </p>
                )}
              </div>
              {isBack && (
                // It has been said when it came back.
                <Alert variant="error" size="sm" role="none">
                  <AlertDescription>
                    <span className="block">{labels.refused(current.title, isBack.why)}</span>
                    {isBack.note !== "" && (
                      <span className="block">{labels.yourWords(isBack.note)}</span>
                    )}
                  </AlertDescription>
                </Alert>
              )}
              {current.amount !== undefined && (
                <DescriptionList
                  items={[
                    {
                      term: labels.amount,
                      value: <span suppressHydrationWarning>{money(current.amount)}</span>,
                    },
                  ]}
                />
              )}
              {facts.length > 0 && (
                <DescriptionList
                  items={facts.map(({ term, value }) => ({ term, value: <bdi>{value}</bdi> }))}
                />
              )}
              {failed && (
                <div className="flex flex-wrap items-center gap-2 text-sm">
                  <span>{labels.loadFailed}</span>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() =>
                      setLoaded((all) => {
                        const rest = { ...all };
                        delete rest[keyOf(current)];
                        return rest;
                      })
                    }
                  >
                    {labels.retry}
                  </Button>
                </div>
              )}
              {isLoading && !failed && (
                <p className="text-muted-foreground text-sm">{labels.loading}</p>
              )}
              {rules.length > 0 && (
                <div className="flex flex-col gap-2">
                  <Under className="font-medium text-sm">{labels.rules}</Under>
                  <ul className="flex flex-col gap-1 text-sm">
                    {rules.map((rule) => (
                      <li key={rule.label} className="flex min-w-0 items-start gap-2">
                        {rule.isMet ? (
                          <CheckIcon aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
                        ) : (
                          <TriangleAlertIcon
                            aria-hidden="true"
                            className="mt-0.5 size-4 shrink-0 text-destructive"
                          />
                        )}
                        <span className="min-w-0">
                          <span className="font-medium">
                            {rule.isMet ? labels.met : labels.unmet}:{" "}
                          </span>
                          <bdi>{rule.label}</bdi>
                          {rule.detail && (
                            <span className="block text-muted-foreground">
                              <bdi>{rule.detail}</bdi>
                            </span>
                          )}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              {files.length > 0 && (
                <div className="flex flex-col gap-2">
                  <Under className="font-medium text-sm">{labels.files}</Under>
                  <ul className="flex flex-col gap-2">
                    {files.map((file) => (
                      <li key={file.name}>
                        <FileItem
                          name={file.name}
                          bytes={file.bytes}
                          href={file.href}
                          size="sm"
                          locale={locale}
                          labels={fileLabels}
                        />
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              <div
                ref={box}
                className="flex min-w-0 flex-col gap-2"
                onMouseDownCapture={hold}
                onClickCapture={hold}
              >
                <DecisionBox
                  subject={current.title}
                  labels={decisionLabels}
                  disabledReason={
                    failed ? labels.loadFirst : isLoading ? labels.stillLoading : undefined
                  }
                  onDecide={(decision, { note }) => decide([current], decision, note)}
                />
                {queue.length > 1 && (
                  <Button
                    size="sm"
                    variant="ghost"
                    className="self-start"
                    aria-label={labels.skipIt(current.title)}
                    onClick={(event) => {
                      if (event.detail < 2) skip();
                    }}
                  >
                    {labels.skip}
                  </Button>
                )}
              </div>
            </article>
          ) : (
            <div
              ref={none}
              tabIndex={-1}
              className="rounded-lg border border-border focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring"
            >
              <EmptyState>
                <EmptyStateTitle render={<Below />}>{labels.empty}</EmptyStateTitle>
                <EmptyStateDescription>{labels.emptyText}</EmptyStateDescription>
              </EmptyState>
            </div>
          )}
        </div>
      </div>
      {region}
    </section>
  );
});
