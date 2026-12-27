"use client";

import { cn } from "cn";
import {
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
  useAnnounce,
  useAsyncAction,
  useListKeys,
  useNow,
} from "glowyx-ui";
import { ChevronLeftIcon, InfoIcon, OctagonAlertIcon, TriangleAlertIcon } from "lucide-react";
import { type KeyboardEvent, type ReactNode, useEffect, useRef, useState } from "react";
import {
  causes as ourCauses,
  alerts as ourExample,
  labels as ourLabels,
  locale as ourLocale,
  me as ourMe,
  people as ourPeople,
  sleeps as ourSleeps,
  text,
} from "./alert-inbox-data";
import type { Ask, AskKind } from "./alert-inbox-panels";
import {
  type Alert,
  type AlertGroup,
  type AlertSeverity,
  gather,
  hasWoken,
  type InboxTab,
  isAsleep,
  type Person,
  rowsOf,
} from "./alert-inbox-rules";

/** What can be done with alarms. A promise that is refused leaves them as they are and says why. */
export interface AlertActions {
  take: (ids: string[]) => unknown;
  give: (change: { ids: string[]; to: string }) => unknown;
  sleep: (change: { ids: string[]; until: Date }) => unknown;
  close: (change: { ids: string[]; cause: string; note: string }) => unknown;
  reopen: (id: string) => unknown;
}

export interface AlertInboxProps extends Omit<SectionProps, "title" | "children"> {
  title?: ReactNode;
  alerts?: readonly Alert[] | undefined;
  me?: Person | undefined;
  people?: readonly Person[] | undefined;
  /** Without them your own alarms can only be read. */
  actions?: AlertActions | undefined;
  causes?: readonly { id: string; label: string }[] | undefined;
  /** How long an alarm can be put to sleep for. */
  sleeps?: readonly { minutes: number; label: string }[] | undefined;
  /** How many alarms your server holds that are not in `alerts` yet. */
  fresh?: number | undefined;
  /** The reader wants to see the new ones. */
  onShowFresh?: (() => void) | undefined;
  now?: Date | number | string | undefined;
  locale?: string | undefined;
  timeZone?: string | undefined;
  labels?: Partial<typeof ourLabels> | undefined;
}

/** The moment of the example, so that its alarm that sleeps stays asleep. */
const EXAMPLE_NOW = "2026-12-27T09:00:00Z";
const PAGE = 100;
const tabs: readonly InboxTab[] = ["open", "mine", "asleep", "closed"];
export const marks: Record<AlertSeverity, { Icon: typeof InfoIcon; colour: string }> = {
  critical: { Icon: OctagonAlertIcon, colour: "text-destructive" },
  warning: { Icon: TriangleAlertIcon, colour: "text-warning" },
  info: { Icon: InfoIcon, colour: "text-info" },
};
const CELL =
  "px-2 py-2 align-top focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring focus-visible:outline-solid";

/** Alarms as they come in: the same ones gathered, taken over, put to sleep and closed with a cause. */
export function AlertInbox({
  title = text.title,
  alerts: given,
  me = ourMe,
  people = ourPeople,
  actions: theirs,
  causes = ourCauses,
  sleeps = ourSleeps,
  fresh = 0,
  onShowFresh,
  now: givenNow,
  locale = ourLocale,
  timeZone,
  labels: words,
  headingLevel,
  ...props
}: AlertInboxProps) {
  const labels = { ...ourLabels, ...words };
  // The example keeps its own alarms and its own moment, so that every button works.
  const [example, setExample] = useState(ourExample);
  const alerts = given ?? example;
  const start = givenNow ?? (given ? undefined : EXAMPLE_NOW);
  const read = useNow({ now: start, paused: !given && givenNow === undefined });
  const now = read ?? 0;
  const actions = theirs ?? (given ? undefined : exampleActions(setExample, people, me));

  const groups = gather(alerts);
  const count = new Intl.NumberFormat(locale);

  // Those that come in later wait above the list until they are asked for.
  const [seen, setSeen] = useState(() => new Set(alerts.map((alert) => alert.id)));
  const burning = groups.filter((group) => group.status === "open");
  const unseen = burning.filter((group) => !group.ids.some((id) => seen.has(id)));
  // Where no row is shown, none can move: a list that loads late, or a quiet one, shows them at once.
  const quiet = unseen.length === burning.length;
  if (quiet && unseen.length > 0) setSeen(new Set(alerts.map((alert) => alert.id)));
  const waiting = quiet ? [] : unseen;
  const held = new Set(waiting.map((group) => group.id));
  const listed = groups.filter((group) => !held.has(group.id));
  const coming = waiting.length + fresh;

  const [tab, setTab] = useState<InboxTab>("open");
  const [limit, setLimit] = useState(PAGE);
  const all = rowsOf(listed, tab, me.id, now);
  const rows = all.slice(0, limit);

  const [chosen, setChosen] = useState<string[]>([]);
  const selected = rows.filter((group) => chosen.includes(group.id));
  const [openKey, setOpenKey] = useState<string | null>(null);
  const same = groups.filter((group) => group.key === openKey);
  const open = same.find((group) => group.status === "open") ?? same[0];

  const [ask, setAsk] = useState<Ask>();
  const [letters, setLetters] = useState(false);
  const [notice, setNotice] = useState<{ text: string; undo?: string[] | undefined }>();
  const heading = useRef<HTMLHeadingElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const incoming = useAnnounce();

  const what = (targets: readonly AlertGroup[]) =>
    targets.length === 1
      ? (targets[0] as AlertGroup).title
      : labels.many(count.format(targets.length));

  const job = useAsyncAction(
    async (
      _context,
      kind: keyof typeof labels.done,
      targets: readonly AlertGroup[],
      send: () => unknown,
    ) => {
      await send();
      return { kind, targets };
    },
    {
      onSuccess: ({ kind, targets }) => {
        setChosen([]);
        setAsk(undefined);
        setNotice({
          text: labels.done[kind](what(targets)),
          undo: kind === "close" ? targets.flatMap((group) => group.ids) : undefined,
        });
      },
      onError: (error) => {
        const why = error instanceof Error && error.message ? error.message : labels.failed;
        setNotice({ text: labels.notDone(why) });
      },
    },
  );

  // A button that has gone must not take the focus with it.
  useEffect(() => {
    if (!notice) return;
    const active = document.activeElement;
    if (active && active !== document.body) return;
    box.current?.focus();
  }, [notice]);

  const act = (kind: keyof typeof labels.done, targets: readonly AlertGroup[], extra = "") => {
    if (!actions || targets.length === 0 || job.pending) return;
    const ids = targets.flatMap((group) => group.ids);
    const [one = "", note = ""] = extra.split("\n");
    setNotice(undefined);
    return job.run(kind, targets, () => {
      if (kind === "take") return actions.take(ids);
      if (kind === "give") return actions.give({ ids, to: one });
      if (kind === "sleep")
        return actions.sleep({ ids, until: new Date(now + Number(one) * 60_000) });
      // A time that is over wakes it.
      if (kind === "wake") return actions.sleep({ ids, until: new Date(now) });
      if (kind === "close") return actions.close({ ids, cause: one, note });
      return Promise.all(ids.map((id) => actions.reopen(id)));
    });
  };
  const question = (kind: AskKind, targets: readonly AlertGroup[], place: Ask["place"]) =>
    setAsk({ kind, place, ids: targets.map((group) => group.id) });

  const targetsOf = (ids: readonly string[]) => rows.filter((group) => ids.includes(group.id));
  const list = useListKeys({
    ids: rows.map((group) => group.id),
    columns: actions ? ["pick", "alarm"] : ["alarm"],
    label: labels.list(labels.tabs[tab]),
    selectionMode: actions ? "multiple" : "none",
    selected: selected.map((group) => group.id),
    onSelectedChange: setChosen,
    letters: letters ? "focus" : false,
    actions: actions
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
    onOpen: (id) => setOpenKey(rows.find((group) => group.id === id)?.key ?? null),
  });

  useIncoming({ groups, fresh, me: me.id, now: read, labels, count }, incoming.announce);

  const Panels = useLater(() => import("./alert-inbox-panels"));
  // Where only one of the two shows, the focus goes with what is shown.
  const listBox = useRef<HTMLElement>(null);
  const from = useRef<string | null>(null);
  const shown = open && Panels ? openKey : null;
  useEffect(() => {
    if (shown === null || !listBox.current) return;
    if (getComputedStyle(listBox.current).display === "none") heading.current?.focus();
  }, [shown]);
  useEffect(() => {
    if (openKey !== null || from.current === null) return;
    list.focus(from.current);
    from.current = null;
  });
  const back = () => {
    from.current = rows.find((group) => group.key === openKey)?.id ?? null;
    if (from.current === null) box.current?.focus();
    setOpenKey(null);
  };

  const moment = (value: number) => <LocalTime value={value} locale={locale} timeZone={timeZone} />;
  const panel = {
    labels,
    people,
    causes,
    sleeps,
    me,
    ask,
    setAsk,
    act: actions ? act : undefined,
    pending: job.pending,
    question,
  };

  return (
    <Section headingLevel={headingLevel} {...props}>
      <SectionHeader className="mb-4">
        <SectionTitle>{title}</SectionTitle>
      </SectionHeader>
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
        {/* It keeps its height, so that the list stays where it is when new ones come. */}
        <div data-slot="alert-inbox-waiting" className="min-h-9">
          {coming > 0 && (tab === "open" || tab === "mine") && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setSeen(new Set(alerts.map((alert) => alert.id)));
                onShowFresh?.();
                box.current?.focus();
              }}
            >
              {labels.waiting(coming, count.format(coming))}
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
              className={cn("min-h-0 min-w-0", openKey !== null && "@max-2xl:hidden")}
            >
              <div ref={box} tabIndex={-1} className="min-w-0 outline-none">
                {rows.length === 0 ? (
                  <p className="p-4 text-muted-foreground">
                    {tab === "open" ? labels.quiet : labels.empty[tab]}
                  </p>
                ) : (
                  <table {...list.listProps} className="w-full text-sm">
                    <tbody>
                      {rows.map((group) => {
                        const { Icon, colour } = marks[group.severity];
                        return (
                          <tr
                            key={group.id}
                            {...list.rowProps(group.id)}
                            className={cn(
                              "border-border border-b aria-selected:bg-muted",
                              group.key === openKey && "bg-muted",
                            )}
                          >
                            {actions && (
                              <td {...list.cellProps(group.id, "pick")} className={CELL}>
                                <Checkbox
                                  aria-label={labels.choose(group.title)}
                                  checked={chosen.includes(group.id)}
                                  onCheckedChange={(on) =>
                                    setChosen((before) =>
                                      on
                                        ? [...before, group.id]
                                        : before.filter((id) => id !== group.id),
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
                                aria-current={group.key === openKey || undefined}
                                onClick={() => setOpenKey(group.key)}
                                className="block w-full min-w-0 rounded-sm text-start font-medium hover:underline forced-colors:aria-current:underline"
                              >
                                <bdi>{group.title}</bdi>
                              </button>
                              <p className="flex flex-wrap items-center gap-x-2 text-muted-foreground">
                                <span className="flex items-center gap-1">
                                  <Icon
                                    aria-hidden="true"
                                    className={cn("size-4 shrink-0", colour)}
                                  />
                                  {labels.severities[group.severity]}
                                </span>
                                {group.count > 1 && (
                                  <span suppressHydrationWarning>
                                    {labels.times(count.format(group.count))}
                                  </span>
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
                              {hasWoken(group, now) && <p className="font-medium">{labels.woke}</p>}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                )}
                {all.length > rows.length && (
                  <Button variant="ghost" className="w-full" onClick={() => setLimit(limit + PAGE)}>
                    {labels.more(count.format(Math.min(PAGE, all.length - rows.length)))}
                  </Button>
                )}
                {Panels && actions && (
                  <Panels.Bar {...panel} targets={selected} onClear={() => setChosen([])} />
                )}
              </div>
            </ScrollBox>
            <ScrollBox
              axis="y"
              label={labels.detail}
              className={cn(
                "min-h-0 min-w-0 @2xl:border-border @2xl:border-s",
                openKey === null && "@max-2xl:hidden",
              )}
              onKeyDown={(event: KeyboardEvent) => {
                if (event.key === "Escape" && !event.defaultPrevented && !ask) back();
              }}
            >
              {open && Panels ? (
                <>
                  <Button variant="ghost" size="sm" className="m-2 mb-0 @2xl:hidden" onClick={back}>
                    <ChevronLeftIcon aria-hidden="true" className="rtl:rotate-180" />
                    {labels.back}
                  </Button>
                  <Panels.Detail
                    {...panel}
                    group={open}
                    now={now}
                    heading={heading}
                    locale={locale}
                    timeZone={timeZone}
                  />
                </>
              ) : (
                <p className="p-6 text-center text-muted-foreground text-sm">{labels.none}</p>
              )}
            </ScrollBox>
          </div>
        </div>
      </div>
      {actions && (
        <label className="mt-3 flex flex-wrap items-center gap-2 text-sm">
          <Checkbox checked={letters} onCheckedChange={(on) => setLetters(on === true)} />
          {labels.letters}
          <span className="text-muted-foreground">{labels.lettersHelp}</span>
        </label>
      )}
      <div className="mt-2 flex min-h-9 flex-wrap items-center gap-3 text-sm">
        <p role="status" className="min-w-0 wrap-anywhere">
          {notice && <bdi>{notice.text}</bdi>}
        </p>
        {notice?.undo && actions && (
          <Button
            variant="outline"
            size="sm"
            loading={job.pending}
            onClick={() => {
              const ids = notice.undo as string[];
              act(
                "reopen",
                groups.filter((group) => group.ids.some((id) => ids.includes(id))),
              );
            }}
          >
            {labels.undo}
          </Button>
        )}
      </div>
      {incoming.region}
    </Section>
  );
}

/** What the example does with its own alarms. */
function exampleActions(
  change: (next: (alerts: readonly Alert[]) => readonly Alert[]) => void,
  people: readonly Person[],
  me: Person,
): AlertActions {
  const set = (ids: string[], part: Partial<Alert>) =>
    change((alerts) =>
      alerts.map((alert) => (ids.includes(alert.id) ? { ...alert, ...part } : alert)),
    );
  return {
    take: (ids) => set(ids, { owner: me }),
    give: ({ ids, to }) => set(ids, { owner: people.find((person) => person.id === to) }),
    sleep: ({ ids, until }) => set(ids, { sleepUntil: until }),
    close: ({ ids }) => set(ids, { status: "closed", sleepUntil: undefined }),
    reopen: (id) => set([id], { status: "open" }),
  };
}

/** Says what others did: grave new alarms by name, the rest counted, and those that wake. */
function useIncoming(
  {
    groups,
    fresh,
    me,
    now,
    labels,
    count,
  }: {
    groups: readonly AlertGroup[];
    fresh: number;
    me: string;
    now: number | null;
    labels: typeof ourLabels;
    count: Intl.NumberFormat;
  },
  announce: (message: string) => void,
) {
  const before = useRef<{
    ids: Set<string>;
    fresh: number;
    owners: Map<string, string | undefined>;
    woken: Set<string>;
  }>(undefined);
  useEffect(() => {
    if (now === null) return;
    const next = {
      ids: new Set(groups.flatMap((group) => group.ids)),
      fresh,
      owners: new Map(groups.map((group) => [group.id, group.owner?.id])),
      woken: new Set(groups.filter((group) => hasWoken(group, now)).map((group) => group.id)),
    };
    const last = before.current;
    before.current = next;
    if (!last) return;
    const messages: string[] = [];
    const arrived = groups.filter(
      (group) => group.status === "open" && !group.ids.some((id) => last.ids.has(id)),
    );
    const grave = arrived.filter((group) => group.severity === "critical").slice(0, 3);
    messages.push(...grave.map((group) => labels.grave(group.title)));
    const others = arrived.length - grave.length + Math.max(0, fresh - last.fresh);
    if (others > 0) messages.push(labels.arrived(others, count.format(others)));
    for (const group of groups) {
      const { owner } = group;
      if (owner && owner.id !== me && last.owners.has(group.id)) {
        if (last.owners.get(group.id) !== owner.id)
          messages.push(labels.tookOver(owner.name, group.title));
      }
      if (next.woken.has(group.id) && !last.woken.has(group.id))
        messages.push(labels.cameBack(group.title));
    }
    if (messages.length > 0) announce(messages.join(". "));
  });
}

/** The part for one alarm and for several comes after the page, which lists them without it. */
function useLater(load: () => Promise<typeof import("./alert-inbox-panels")>) {
  const [part, setPart] = useState<typeof import("./alert-inbox-panels")>();
  const bring = useRef(load);
  useEffect(() => {
    let there = true;
    void bring.current().then((module) => {
      if (there) setPart(module);
    });
    return () => {
      there = false;
    };
  }, []);
  return part;
}
