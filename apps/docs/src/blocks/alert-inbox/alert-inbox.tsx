"use client";

import { cn } from "cn";
import {
  type AddressSearch,
  addressField,
  Button,
  Checkbox,
  LocalTime,
  ScrollBox,
  Section,
  SectionHeader,
  type SectionProps,
  SectionTitle,
  Toggle,
  ToggleGroup,
  useAddressState,
  useAnnounce,
  useAsyncAction,
  useListKeys,
  useNow,
} from "glowyx-ui";
import { ChevronLeftIcon, InfoIcon, OctagonAlertIcon, TriangleAlertIcon } from "lucide-react";
import {
  type FocusEvent,
  type KeyboardEvent,
  type MouseEvent,
  type ReactNode,
  type RefObject,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  causes as ourCauses,
  alerts as ourExample,
  labels as ourLabels,
  locale as ourLocale,
  me as ourMe,
  now as ourNow,
  people as ourPeople,
  sleeps as ourSleeps,
  text,
} from "./alert-inbox-data";
import type { Ask, AskKind, Extra } from "./alert-inbox-panels";
import {
  type Alert,
  type AlertGroup,
  type AlertSeverity,
  gather,
  hasWoken,
  type InboxTab,
  inPlace,
  instant,
  isAsleep,
  type Person,
  rankOf,
  refusalsIn,
  rowsOf,
} from "./alert-inbox-rules";

/**
 * What can be done with alarms. Each gets the alarms too as the reader saw them, so that your server can
 * refuse what has changed since. A promise that is refused, or an answer as `refusalsIn` reads it, leaves
 * them as they are and says why.
 */
export interface AlertActions {
  take: (ids: string[], seen: readonly AlertGroup[]) => unknown;
  give: (change: { ids: string[]; to: string }, seen: readonly AlertGroup[]) => unknown;
  sleep: (change: { ids: string[]; until: Date }, seen: readonly AlertGroup[]) => unknown;
  close: (
    change: { ids: string[]; cause: string; note: string },
    seen: readonly AlertGroup[],
  ) => unknown;
  reopen: (id: string, seen: readonly AlertGroup[]) => unknown;
}

export interface AlertInboxProps extends Omit<SectionProps, "title" | "children"> {
  title?: ReactNode;
  alerts?: readonly Alert[] | undefined;
  /** Who reads. Without it nothing is "Mine". */
  me?: Person | undefined;
  /** To whom alarms can be given. Without them nobody can give one. */
  people?: readonly Person[] | undefined;
  /** Without them your own alarms can only be read. */
  actions?: AlertActions | undefined;
  causes?: readonly { id: string; label: string }[] | undefined;
  /** How long an alarm can be put to sleep for. */
  sleeps?: readonly { minutes: number; label: string }[] | undefined;
  /** How many alarms your server holds that are not in `alerts` yet. */
  fresh?: number | undefined;
  /** The reader wants to see the new ones. What then comes in `alerts` isn't held back. */
  onShowFresh?: (() => void) | undefined;
  /** When `alerts` were last known to be right. Without it the page can't say that they are old. */
  updatedAt?: string | number | Date | undefined;
  /** After how many milliseconds without news the list counts as old. Default 300,000. */
  staleAfter?: number | undefined;
  /** Stands before the name `alarm` in the address, which keeps the open one. Default `""`. */
  prefix?: string | undefined;
  /** The query of the page's address as your server has it: the page's `searchParams`. */
  address?: AddressSearch | undefined;
  /** Writes the address in place of `window.history`, for a router that keeps a state of its own. */
  navigate?: ((search: string, history: "replace" | "push") => void) | undefined;
  now?: Date | number | string | undefined;
  locale?: string | undefined;
  timeZone?: string | undefined;
  labels?: Partial<typeof ourLabels> | undefined;
}

const PAGE = 100;
/** After so long without an answer the page says that nobody knows. */
const PATIENCE = 30_000;
/** So long the buttons don't react after something else has taken the place of what was there. */
const HOLD = 400;
/** News is said at once, and what comes after it together, so often at most. */
const SAY_EVERY = 5_000;
/** So long what your server held back may take to come in. */
const LET_IN = 30_000;
const nobody: Person = { id: "", name: "" };
const tabs: readonly InboxTab[] = ["open", "mine", "asleep", "closed"];
const marks: Record<AlertSeverity, { Icon: typeof InfoIcon; colour: string }> = {
  critical: { Icon: OctagonAlertIcon, colour: "text-destructive" },
  warning: { Icon: TriangleAlertIcon, colour: "text-warning" },
  info: { Icon: InfoIcon, colour: "text-info" },
};
const CELL =
  "px-2 py-2 align-top focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring focus-visible:outline-solid";

type Kind = keyof typeof ourLabels.done;

/** What was sent. */
interface Sent {
  kind: Kind;
  about: readonly AlertGroup[];
  ids: string[];
  ask: Ask | undefined;
  send: () => unknown;
}

/** Alarms as they come in: the same ones gathered, taken over, put to sleep and closed with a cause. */
export function AlertInbox({
  title = text.title,
  alerts: given,
  me: ownMe,
  people: ownPeople,
  actions: theirs,
  causes = ourCauses,
  sleeps = ourSleeps,
  fresh = 0,
  onShowFresh,
  updatedAt,
  staleAfter = 300_000,
  prefix,
  address: givenAddress,
  navigate,
  now: givenNow,
  locale = ourLocale,
  timeZone,
  labels: words,
  headingLevel,
  ...props
}: AlertInboxProps) {
  const labels = { ...ourLabels, ...words };
  // The sample keeps its own alarms and its own moment, so that every button works. Its people aren't yours.
  const [sample, setSample] = useState(ourExample);
  const alerts = given ?? sample;
  const me = ownMe ?? (given ? nobody : ourMe);
  const people = ownPeople ?? (given ? [] : ourPeople);
  const isStill = !given && givenNow === undefined;
  const read = useNow({ now: givenNow ?? (isStill ? ourNow : undefined), paused: isStill });
  const now = read ?? 0;
  /** The time of a press: what is drawn may be a minute behind. */
  // eslint-disable-next-line react-hooks/purity -- at a press, never while drawing
  const clock = () => (isStill ? now : Date.now());
  const actions =
    theirs ?? (given ? undefined : sampleActions(setSample, { people, me, causes, labels }));

  const groups = useMemo(() => gather(alerts), [alerts]);
  const count = new Intl.NumberFormat(locale);
  const age = useAge(updatedAt, read);
  const isOld = Number.isNaN(age) || age > staleAfter;

  // ---- New ones wait above the list until they are asked for.

  const everything = () => new Set(alerts.map((alert) => alert.id));
  const [seen, setSeen] = useState(everything);
  /** The new ones of the server were asked for, and are on their way. */
  const [isLetting, setLetting] = useState(false);
  const isNew = (group: AlertGroup) =>
    group.status === "open" && !isAsleep(group, now) && !group.ids.some((id) => seen.has(id));
  const unseen = groups.filter(isNew);
  const burning = rowsOf(groups, "open", me.id, now);
  // Where no row is shown, none can move: a list that loads late, or a quiet one, shows them at once.
  const isLetIn = unseen.length > 0 && (isLetting || unseen.length === burning.length);
  const held = new Set(isLetIn ? [] : unseen);
  const listed = groups.filter((group) => !held.has(group));
  const coming = held.size + fresh;
  useEffect(() => {
    if (!isLetting) return;
    const timer = setTimeout(() => setLetting(false), LET_IN);
    return () => clearTimeout(timer);
  }, [isLetting]);

  // ---- The rows, which keep their places until somebody sorts them.

  const [tab, setTab] = useState<InboxTab>("open");
  const [limit, setLimit] = useState(PAGE);
  const [order, setOrder] = useState<readonly string[]>(() => burning.map((group) => group.id));
  const sorted = rowsOf(listed, tab, me.id, now);
  const all = inPlace(sorted, order);
  if (isLetIn) {
    setSeen(everything());
    setLetting(false);
    setOrder([]);
  } else if (all.length !== order.length || all.some((group, i) => group.id !== order[i])) {
    setOrder(all.map((group) => group.id));
  }
  const isMoved = all.some((group, i) => group !== sorted[i]);
  const rows = all.slice(0, limit);

  const [chosen, setChosen] = useState<readonly string[]>([]);
  const selected = rows.filter((group) => chosen.includes(group.id));

  // ---- The open one, which stands in the address.

  const [{ alarm }, setAddress] = useAddressState(
    { alarm: addressField.text() },
    { prefix, initial: givenAddress, navigate },
  );
  const same = alarm ? groups.filter((group) => group.key === alarm) : [];
  /** One key may be open and closed. */
  const [side, setSide] = useState<AlertGroup["status"]>(() =>
    same.some((group) => group.status === "open") ? "open" : "closed",
  );
  const open = same.find((group) => group.status === side) ?? same[0];
  if (open && open.status !== side) setSide(open.status);
  const openedAt = useRef(0);

  const [ask, setAsk] = useState<Ask>();
  const asked = ask ? groups.filter((group) => ask.ids.includes(group.id)) : [];
  // What it asks about has gone, or was closed by somebody else.
  if (ask && asked.length === 0) setAsk(undefined);

  const show = (group: AlertGroup | undefined) => {
    if (!group) return;
    setSide(group.status);
    setAddress({ alarm: group.key }, { history: alarm ? "replace" : "push" });
    setAsk((last) => (last?.place === "detail" ? undefined : last));
    // eslint-disable-next-line react-hooks/purity -- at a press, never while drawing
    openedAt.current = Date.now();
  };
  const back = () => setAddress({ alarm: "" }, { history: "replace" });
  const holdBack = (event: MouseEvent) => {
    if (event.detail < 2 || Date.now() - openedAt.current > HOLD) return;
    event.preventDefault();
    event.stopPropagation();
  };

  // ---- What is done.

  const [letters, setLetters] = useState(false);
  const [notice, setNotice] = useState<{ text: string; undo?: readonly string[] | undefined }>();
  const [say, region] = useSay();
  /** What I have asked for myself, by row, so that it isn't said as somebody else's. */
  const own = useRef(new Map<string, string>());

  const what = (targets: readonly AlertGroup[]) =>
    targets.length === 1
      ? (targets[0] as AlertGroup).title
      : labels.many(targets.length, count.format(targets.length));
  const whyOf = (error: unknown) =>
    error instanceof Error && error.message ? error.message : labels.failed;

  const job = useAsyncAction(
    async (_context, { ids, send }: Sent) => refusalsIn(await send(), ids, labels.failed),
    {
      onSuccess: (refused, { kind, about, ids, ask: from }) => {
        const failed = about.filter((group) => group.ids.some((id) => refused.has(id)));
        const done = about.filter((group) => !failed.includes(group));
        for (const { id } of failed) own.current.delete(id);
        const words = [
          ...(done.length > 0 ? [labels.done[kind](what(done))] : []),
          ...failed.map((group) =>
            labels.notDone(
              group.title,
              refused.get(group.ids.find((id) => refused.has(id)) ?? "") ?? "",
            ),
          ),
        ];
        const undo = kind === "close" ? ids.filter((id) => !refused.has(id)) : [];
        setNotice({ text: words.join(" "), undo });
        if (done.length === 0) return;
        // Somebody may have chosen others by now, or asked something else.
        setChosen((last) => last.filter((id) => !done.some((group) => group.id === id)));
        setAsk((last) => (last === from ? undefined : last));
      },
      onError: (error, { about }) => {
        for (const { id } of about) own.current.delete(id);
        setNotice({ text: labels.notDone(what(about), whyOf(error)) });
      },
    },
  );

  const act = (
    kind: Kind,
    targets: readonly AlertGroup[],
    { value = "", note = "", only }: Extra = {},
  ) => {
    if (!actions || targets.length === 0) return;
    if (job.pending) {
      setNotice({ text: labels.busy });
      return;
    }
    const about =
      kind === "take" ? targets.filter((group) => group.owner?.id !== me.id) : [...targets];
    const ids = about
      // Of those that were closed under one key at different times, the newest is meant.
      .flatMap((group) => (kind === "reopen" && !only ? group.ids.slice(0, 1) : group.ids))
      .filter((id) => !only || only.includes(id));
    if (ids.length === 0) {
      setNotice({ text: labels.yours(what(targets)) });
      return;
    }
    const send = () => {
      if (kind === "take") return actions.take(ids, about);
      if (kind === "give") return actions.give({ ids, to: value }, about);
      if (kind === "sleep") {
        const until = new Date(clock() + Number(value) * 60_000);
        return actions.sleep({ ids, until }, about);
      }
      // A time that is over wakes it: that of the page, which may be a little behind.
      if (kind === "wake") return actions.sleep({ ids, until: new Date(now) }, about);
      if (kind === "close") return actions.close({ ids, cause: value, note }, about);
      return reopenAll(ids, (id) => actions.reopen(id, about), labels.failed, whyOf);
    };
    const expected = kind === "give" ? value : kind;
    for (const { id } of about) own.current.set(id, expected);
    setNotice(undefined);
    const patience = setTimeout(() => {
      // The buttons come back. What came of it, the list will show.
      job.cancel();
      setNotice({ text: labels.noAnswer(what(about)) });
    }, PATIENCE);
    void job.run({ kind, about, ids, ask, send }).then(() => clearTimeout(patience));
  };

  const asker = useRef<HTMLElement>(null);
  const question = (kind: AskKind, targets: readonly AlertGroup[], place: Ask["place"]) => {
    if (targets.length === 0) return;
    const { activeElement, body } = document;
    // Safari gives a pressed button no focus.
    asker.current = activeElement === body ? null : (activeElement as HTMLElement | null);
    setAsk({
      kind,
      place,
      ids: targets.map((group) => group.id),
      // Those that come in while somebody thinks about it are none that were read.
      alerts: targets.flatMap((group) => group.ids),
    });
  };
  const reopenable = (notice?.undo ?? []).filter((id) =>
    alerts.some((alert) => alert.id === id && alert.status === "closed"),
  );

  // ---- The list and its keys.

  const heading = useRef<HTMLElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const targetsOf = (ids: readonly string[]) => rows.filter((group) => ids.includes(group.id));
  const list = useListKeys({
    ids: rows.map((group) => group.id),
    columns: actions ? ["pick", "alarm"] : ["alarm"],
    label: labels.list(labels.tabs[tab]),
    selectionMode: actions ? "multiple" : "none",
    selected: selected.map((group) => group.id),
    onSelectedChange: setChosen,
    letters: letters ? "focus" : false,
    emptyFocus: box,
    actions:
      actions && tab !== "closed"
        ? [
            { key: "t", label: labels.take, run: (ids) => act("take", targetsOf(ids)) },
            {
              key: "s",
              label: labels.sleep,
              run: (ids) => question("sleep", targetsOf(ids), "bar"),
            },
            {
              key: "c",
              label: labels.close,
              run: (ids) => question("close", targetsOf(ids), "bar"),
            },
          ]
        : [],
    onOpen: (id) => show(rows.find((group) => group.id === id)),
  });

  useIncoming(
    {
      groups,
      fresh,
      me: me.id,
      now: read,
      labels,
      count,
      own,
      // Whoever has it before them, or in hand, wants to know that it has gone.
      watched: (group) =>
        group === open ||
        group.owner?.id === me.id ||
        [...chosen, ...(ask?.ids ?? [])].includes(group.id),
    },
    say,
  );

  const [Panels, isBroken, reload] = useLater(() => import("./alert-inbox-panels"));

  // ---- The focus.

  const listBox = useRef<HTMLElement>(null);
  const detailBox = useRef<HTMLElement>(null);
  /** Where the focus was last. What has it may go, by one's own press or by somebody else's. */
  const place = useRef<"list" | "detail">(null);
  useLayoutEffect(() => {
    const { activeElement, body } = document;
    if (!place.current || (activeElement && activeElement !== body)) return;
    const from = asker.current;
    if (!ask) asker.current = null;
    if (!ask && from?.isConnected) from.focus();
    else if (place.current === "detail") heading.current?.focus();
    else if (rows.length > 0) list.focus();
    else box.current?.focus();
  });
  // Where only one of the two shows, the focus goes with what is shown.
  const isShown = alarm !== "" && (Panels !== undefined || isBroken);
  const before = useRef(alarm);
  // biome-ignore lint/correctness/useExhaustiveDependencies: only when another one is shown
  useEffect(() => {
    const last = before.current;
    before.current = alarm;
    if (alarm && isShown && listBox.current) {
      if (getComputedStyle(listBox.current).display === "none") heading.current?.focus();
    } else if (!alarm && last && place.current === "detail") {
      const row = rows.find((group) => group.key === last);
      if (rows.length > 0) list.focus(row?.id);
      else box.current?.focus();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only when another one is shown
  }, [alarm, isShown]);

  const moment = (value: number) => <LocalTime value={value} locale={locale} timeZone={timeZone} />;
  const ago = () => {
    const format = new Intl.RelativeTimeFormat(locale, { numeric: "always" });
    const past = Math.floor(age / 60_000);
    return past < 90
      ? format.format(-past, "minute")
      : format.format(-Math.floor(past / 60), "hour");
  };
  const wordOf = (severity: string) =>
    Object.hasOwn(labels.severities, severity) ? labels.severities[severity] : severity;
  const panel = {
    labels,
    people,
    causes,
    sleeps,
    me,
    count,
    act: actions ? act : undefined,
    pending: job.pending,
    question,
    onCancel: () => setAsk(undefined),
  };
  const several = (group: AlertGroup) => labels.times(group.count, count.format(group.count));

  return (
    <Section headingLevel={headingLevel} {...props}>
      <SectionHeader className="mb-4">
        <SectionTitle>{title}</SectionTitle>
      </SectionHeader>
      {/* biome-ignore lint/a11y/noStaticElementInteractions: it only notes where the focus is. */}
      <div
        className="min-w-0"
        onFocus={(event: FocusEvent<HTMLElement>) => {
          place.current = detailBox.current?.contains(event.target) ? "detail" : "list";
        }}
        onBlur={(event: FocusEvent<HTMLElement>) => {
          // The window was left, and not what is in it.
          if (document.activeElement === event.target) return;
          if (!event.currentTarget.contains(event.relatedTarget)) place.current = null;
        }}
      >
        <div className="flex min-w-0 flex-col gap-2">
          <ToggleGroup
            aria-label={labels.views}
            variant="outline"
            size="sm"
            className="max-w-full flex-wrap self-start"
            value={[tab]}
            onValueChange={([next]) => {
              if (!next) return;
              setTab(next as InboxTab);
              setOrder([]);
              setChosen([]);
              setAsk(undefined);
              setLimit(PAGE);
            }}
          >
            {tabs.map((value) => (
              <Toggle key={value} value={value}>
                {labels.tabs[value]}
                <span className="ms-1.5 tabular-nums" suppressHydrationWarning>
                  {count.format(rowsOf(listed, value, me.id, now).length)}
                </span>
              </Toggle>
            ))}
          </ToggleGroup>
          {(isOld || (updatedAt !== undefined && read === null)) && (
            <p
              role="status"
              data-slot="alert-inbox-old"
              className="flex min-w-0 items-start gap-2 rounded-lg border border-border bg-muted px-3 py-2 text-sm wrap-anywhere"
              suppressHydrationWarning
            >
              {isOld && (Number.isNaN(age) ? labels.noAge : labels.old(ago()))}
            </p>
          )}
          {/* It keeps its height, so that the list stays where it is when new ones come. */}
          <div data-slot="alert-inbox-waiting" className="flex min-h-9 flex-wrap gap-2">
            {coming > 0 && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  if (tab !== "open") {
                    setTab("open");
                    setChosen([]);
                    setAsk(undefined);
                  }
                  setSeen(everything());
                  setOrder([]);
                  setLimit(PAGE);
                  setLetting(fresh > 0);
                  onShowFresh?.();
                  const [first] = burning;
                  if (first) list.focus(first.id);
                  else box.current?.focus();
                }}
              >
                {labels.waiting(coming, count.format(coming))}
              </Button>
            )}
            {isMoved && (
              <Button variant="ghost" size="sm" onClick={() => setOrder([])}>
                {labels.sort}
              </Button>
            )}
          </div>
          {/* Two columns where there is room, else the list or the alarm. */}
          <div className="@container min-w-0">
            <div className="grid h-[36rem] min-w-0 @2xl:grid-cols-[22rem_minmax(0,1fr)] grid-cols-[minmax(0,1fr)] grid-rows-[minmax(0,1fr)] overflow-hidden rounded-xl border border-border">
              <ScrollBox
                axis="y"
                ref={listBox}
                label={labels.list(labels.tabs[tab])}
                className={cn("min-h-0 min-w-0", alarm !== "" && "@max-2xl:hidden")}
              >
                <div ref={box} tabIndex={-1} className="min-w-0 outline-none">
                  {rows.length === 0 ? (
                    <p className="p-4 text-muted-foreground">
                      {tab !== "open"
                        ? labels.empty[tab]
                        : fresh > 0 || isOld
                          ? labels.notQuiet
                          : labels.quiet}
                    </p>
                  ) : (
                    <table {...list.listProps} className="w-full text-sm">
                      <tbody>
                        {rows.map((group) => {
                          const { Icon, colour } = Object.hasOwn(marks, group.severity)
                            ? marks[group.severity]
                            : marks.warning;
                          return (
                            <tr
                              key={group.id}
                              {...list.rowProps(group.id)}
                              className={cn(
                                "border-border border-b aria-selected:bg-muted",
                                group === open && "bg-muted",
                              )}
                            >
                              {actions && (
                                <td {...list.cellProps(group.id, "pick")} className={CELL}>
                                  <Checkbox
                                    aria-label={labels.choose(group.title)}
                                    checked={chosen.includes(group.id)}
                                    onCheckedChange={(on) =>
                                      setChosen((last) =>
                                        on
                                          ? [...last, group.id]
                                          : last.filter((id) => id !== group.id),
                                      )
                                    }
                                  />
                                </td>
                              )}
                              <td
                                {...list.cellProps(group.id, "alarm")}
                                className={cn(CELL, "w-full min-w-0 wrap-anywhere")}
                              >
                                <button
                                  type="button"
                                  tabIndex={-1}
                                  aria-current={group === open || undefined}
                                  onClick={() => show(group)}
                                  className="block min-h-6 w-full min-w-0 rounded-sm text-start font-medium hover:underline forced-colors:aria-current:underline"
                                >
                                  <bdi>{group.title}</bdi>
                                </button>
                                <p className="flex flex-wrap items-center gap-x-2 text-muted-foreground">
                                  <span className="flex items-center gap-1">
                                    <Icon
                                      aria-hidden="true"
                                      className={cn("size-4 shrink-0", colour)}
                                    />
                                    {wordOf(group.severity)}
                                  </span>
                                  {group.count > 1 && (
                                    <bdi suppressHydrationWarning>{several(group)}</bdi>
                                  )}
                                  {moment(group.lastAt)}
                                </p>
                                {group.owner && (
                                  <p>
                                    <bdi>{labels.takenBy(group.owner.name)}</bdi>
                                  </p>
                                )}
                                {isAsleep(group, now) && (
                                  <p>
                                    {labels.asleepUntil} {moment(group.sleepUntil as number)}
                                  </p>
                                )}
                                {hasWoken(group, now) && (
                                  <p className="font-medium">{labels.woke}</p>
                                )}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  )}
                  {all.length > rows.length && (
                    <Button
                      variant="ghost"
                      className="w-full"
                      onClick={() => {
                        // The button goes with the last of them: the first new row takes the focus.
                        const next = all[limit];
                        setLimit(limit + PAGE);
                        if (next) list.focus(next.id);
                      }}
                    >
                      {labels.more(
                        Math.min(PAGE, all.length - rows.length),
                        count.format(Math.min(PAGE, all.length - rows.length)),
                      )}
                    </Button>
                  )}
                  {Panels && actions && (
                    <Panels.Bar
                      {...panel}
                      targets={selected}
                      ask={ask?.place === "bar" ? ask : undefined}
                      asked={asked}
                      what={what(asked)}
                      list={box}
                      locale={locale}
                      onClear={() => setChosen([])}
                    />
                  )}
                </div>
              </ScrollBox>
              <ScrollBox
                axis="y"
                ref={detailBox}
                label={labels.detail}
                className={cn(
                  "min-h-0 min-w-0 @2xl:border-border @2xl:border-s",
                  alarm === "" && "@max-2xl:hidden",
                )}
                onKeyDown={(event: KeyboardEvent) => {
                  if (event.key === "Escape" && !event.defaultPrevented && alarm) back();
                }}
                // The second half of a double press on the row that was here. Beside a button it would
                // take the focus off the title.
                onMouseDownCapture={holdBack}
                onClickCapture={holdBack}
              >
                {alarm && (
                  <Button variant="ghost" size="sm" className="m-2 mb-0 @2xl:hidden" onClick={back}>
                    <ChevronLeftIcon aria-hidden="true" className="rtl:rotate-180" />
                    {labels.back}
                  </Button>
                )}
                {open && Panels ? (
                  <Panels.Detail
                    {...panel}
                    group={open}
                    now={now}
                    heading={heading}
                    ask={ask?.place === "detail" && asked.includes(open) ? ask : undefined}
                    severity={wordOf(open.severity) ?? ""}
                    several={several(open)}
                    locale={locale}
                    timeZone={timeZone}
                  />
                ) : (
                  <div
                    // What was here has gone: the focus stays.
                    ref={heading as RefObject<HTMLDivElement>}
                    tabIndex={-1}
                    className="flex flex-col items-center gap-3 p-6 text-center text-muted-foreground text-sm outline-none"
                  >
                    {!alarm
                      ? labels.none
                      : !open
                        ? labels.gone
                        : isBroken
                          ? labels.notLoaded
                          : labels.loading}
                    {isBroken && (
                      <Button variant="outline" size="sm" onClick={reload}>
                        {labels.retry}
                      </Button>
                    )}
                  </div>
                )}
              </ScrollBox>
            </div>
          </div>
        </div>
        {actions && (
          <label className="mt-3 flex min-h-6 flex-wrap items-center gap-2 text-sm">
            <Checkbox checked={letters} onCheckedChange={(on) => setLetters(on === true)} />
            {labels.letters}
            <span className="text-muted-foreground">{labels.lettersHelp}</span>
          </label>
        )}
        <div className="mt-2 flex min-h-9 flex-wrap items-center gap-3 text-sm">
          <p role="status" className="min-w-0 wrap-anywhere">
            {notice && <bdi>{notice.text}</bdi>}
          </p>
          {reopenable.length > 0 && actions && (
            <Button
              variant="outline"
              size="sm"
              loading={job.pending}
              onClick={() =>
                act(
                  "reopen",
                  groups.filter((group) => group.ids.some((id) => reopenable.includes(id))),
                  { only: reopenable },
                )
              }
            >
              {labels.undo(reopenable.length)}
            </Button>
          )}
        </div>
        {region}
      </div>
    </Section>
  );
}

/** Each by itself, so that one that is refused doesn't hide those that were done. */
async function reopenAll(
  ids: readonly string[],
  reopen: (id: string) => unknown,
  failed: string,
  whyOf: (error: unknown) => string,
) {
  const answers = await Promise.all(
    ids.map(async (id) => {
      try {
        return refusalsIn(await reopen(id), [id], failed);
      } catch (error) {
        return new Map([[id, whyOf(error)]]);
      }
    }),
  );
  return { ok: true, data: Object.fromEntries(answers.flatMap((answer) => [...answer])) };
}

/** What the sample does with its own alarms. */
function sampleActions(
  change: (next: (alerts: readonly Alert[]) => readonly Alert[]) => void,
  {
    people,
    me,
    causes,
    labels: { steps },
  }: {
    people: readonly Person[];
    me: Person;
    causes: readonly { id: string; label: string }[];
    labels: typeof ourLabels;
  },
): AlertActions {
  const set = (ids: readonly string[], text: string, part: Partial<Alert>) =>
    change((alerts) =>
      alerts.map((alert) =>
        ids.includes(alert.id)
          ? { ...alert, ...part, events: [{ at: ourNow, text }, ...alert.events] }
          : alert,
      ),
    );
  return {
    take: (ids) => set(ids, steps.take(me.name), { owner: me }),
    give: ({ ids, to }) => {
      const owner = people.find((person) => person.id === to);
      set(ids, steps.give(owner?.name ?? ""), { owner });
    },
    sleep: ({ ids, until }) => set(ids, steps.sleep, { sleepUntil: until }),
    close: ({ ids, cause, note }) => {
      const label = causes.find((one) => one.id === cause)?.label ?? cause;
      set(ids, steps.close(label, note), { status: "closed", sleepUntil: undefined });
    },
    reopen: (id) => set([id], steps.reopen, { status: "open" }),
  };
}

/**
 * How old the list is in milliseconds, or `NaN` where nobody can read when it was made. A server's
 * clock may be ahead: its news is as old as it has been here.
 */
function useAge(updatedAt: string | number | Date | undefined, reader: number | null): number {
  const value = updatedAt === undefined ? undefined : (instant(updatedAt) ?? Number.NaN);
  const [heard, setHeard] = useState({ value, at: reader });
  const isSame = Object.is(heard.value, value);
  if (!isSame || (heard.at === null && reader !== null)) setHeard({ value, at: reader });
  const came = isSame ? heard.at : reader;
  if (value === undefined) return 0;
  if (reader === null || came === null) return Number.isNaN(value) ? value : 0;
  return Math.max(0, reader - Math.min(value, came));
}

/** What has happened since it was said last. */
interface News {
  sentences: string[];
  /** How many new alarms are only counted. */
  others: number;
}

/** Says news, and gathers what comes while it speaks: nothing is lost in a storm. */
function useSay() {
  const { announce, region } = useAnnounce({ delay: 0 });
  const waiting = useRef<News>({ sentences: [], others: 0 });
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const say = useCallback(
    ({ sentences, others }: News, arrived: (others: number) => string) => {
      waiting.current.sentences.push(...sentences);
      waiting.current.others += others;
      const flush = () => {
        const { sentences, others } = waiting.current;
        waiting.current = { sentences: [], others: 0 };
        timer.current = undefined;
        if (sentences.length === 0 && others === 0) return;
        announce([...sentences, ...(others > 0 ? [arrived(others)] : [])].join(". "));
        timer.current = setTimeout(flush, SAY_EVERY);
      };
      if (timer.current === undefined) timer.current = setTimeout(flush, 500);
    },
    [announce],
  );
  useEffect(
    () => () => {
      clearTimeout(timer.current);
      timer.current = undefined;
    },
    [],
  );
  return [say, region] as const;
}

/** Says what others did: grave alarms by name, the rest counted, and those that wake or are closed. */
function useIncoming(
  {
    groups,
    fresh,
    me,
    now,
    labels,
    count,
    own,
    watched,
  }: {
    groups: readonly AlertGroup[];
    fresh: number;
    me: string;
    now: number | null;
    labels: typeof ourLabels;
    count: Intl.NumberFormat;
    own: RefObject<Map<string, string>>;
    watched: (group: AlertGroup) => boolean;
  },
  say: ReturnType<typeof useSay>[0],
) {
  const before = useRef<{
    ids: Set<string>;
    fresh: number;
    open: Map<string, AlertGroup>;
    woken: Set<string>;
    watched: Set<string>;
  }>(undefined);
  useEffect(() => {
    if (now === null) return;
    const burning = groups.filter((group) => group.status === "open");
    const next = {
      ids: new Set(groups.flatMap((group) => group.ids)),
      fresh,
      open: new Map(burning.map((group) => [group.id, group])),
      woken: new Set(burning.filter((group) => hasWoken(group, now)).map((group) => group.id)),
      watched: new Set(burning.filter(watched).map((group) => group.id)),
    };
    const last = before.current;
    before.current = next;
    if (!last) return;
    /** Whether it is what I have asked for. Then it was said already. */
    const isMine = (id: string, expected: string) => {
      if (own.current.get(id) !== expected) return false;
      own.current.delete(id);
      return true;
    };
    const sentences: string[] = [];
    let others = Math.max(0, fresh - last.fresh);
    for (const group of burning) {
      const was = last.open.get(group.id);
      const isGrave = rankOf(group.severity) === 2;
      if (!was) {
        if (group.ids.some((id) => last.ids.has(id))) continue;
        if (isGrave) sentences.push(labels.grave(group.title));
        else others += 1;
        continue;
      }
      if (isGrave && rankOf(was.severity) < 2) sentences.push(labels.grave(group.title));
      const { owner } = group;
      if (owner && owner.id !== was.owner?.id && owner.id !== me && !isMine(group.id, owner.id))
        sentences.push(labels.tookOver(owner.name, group.title));
      if (next.woken.has(group.id) && !last.woken.has(group.id) && !isMine(group.id, "wake"))
        sentences.push(labels.cameBack(group.title));
    }
    for (const [id, group] of last.open) {
      if (next.open.has(id) || isMine(id, "close")) continue;
      if (last.watched.has(id)) sentences.push(labels.closedElsewhere(group.title));
    }
    if (sentences.length + others > 0)
      say({ sentences, others }, (n) => labels.arrived(n, count.format(n)));
  });
}

type PanelsModule = typeof import("./alert-inbox-panels");

/** The part for one alarm and for several comes after the page, which lists them without it. */
function useLater(load: () => Promise<PanelsModule>) {
  const [part, setPart] = useState<PanelsModule | "broken">();
  const bring = useRef(load);
  const fetchPart = useCallback(() => {
    let isLeft = false;
    bring.current().then(
      (module) => !isLeft && setPart(module),
      () => !isLeft && setPart("broken"),
    );
    return () => {
      isLeft = true;
    };
  }, []);
  useEffect(() => fetchPart(), [fetchPart]);
  const retry = () => {
    setPart(undefined);
    fetchPart();
  };
  return part === "broken" ? ([undefined, true, retry] as const) : ([part, false, retry] as const);
}
