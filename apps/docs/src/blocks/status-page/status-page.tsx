"use client";

import { cn } from "cn";
import {
  LocalTime,
  Section,
  SectionDescription,
  SectionHeader,
  SectionItemTitle,
  type SectionProps,
  SectionTitle,
  Timeline,
  TimelineContent,
  TimelineItem,
  TimelineMarker,
  TimelineTime,
  TimelineTitle,
  UptimeBar,
  type UptimeStatus,
  useNow,
  usePageVisible,
} from "glowyx-ui";
import {
  CircleAlertIcon,
  CircleCheckIcon,
  CircleHelpIcon,
  CircleXIcon,
  WrenchIcon,
} from "lucide-react";
import {
  type FocusEvent,
  type ReactNode,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import {
  groups as ourGroups,
  incidents as ourIncidents,
  labels as ourLabels,
  locale as ourLocale,
  planned as ourPlanned,
  updatedAt as ourUpdated,
  type StatusGroup,
  type StatusPageIncident,
  type StatusWork,
  text,
} from "./status-page-data";
import { knownStatus, type OverallStatus, overallOf, shareBelow } from "./status-page-rules";

export interface StatusNews {
  groups: readonly StatusGroup[];
  incidents: readonly StatusPageIncident[];
  planned?: readonly StatusWork[] | undefined;
  updatedAt: string | number | Date;
}

export interface StatusPageProps extends Omit<SectionProps, "title" | "children"> {
  title?: ReactNode;
  description?: ReactNode;
  groups?: readonly StatusGroup[] | undefined;
  incidents?: readonly StatusPageIncident[] | undefined;
  planned?: readonly StatusWork[] | undefined;
  /** When your server last looked. Without it, and without `refresh`, nothing counts as old. */
  updatedAt?: string | number | Date | undefined;
  /** After how many milliseconds without news the answer counts as old. Default 300,000. */
  staleAfter?: number | undefined;
  /**
   * Brings newer figures, every minute while the page is looked at, and at once when somebody comes
   * back to it. What it brought last counts as newer than props without `updatedAt`.
   */
  refresh?: ((signal: AbortSignal) => Promise<StatusNews>) | undefined;
  /** What people can sign up with, under "Tell me". */
  subscribe?: ReactNode | undefined;
  labels?: Partial<typeof ourLabels> | undefined;
  now?: Date | number | undefined;
  locale?: string | undefined;
  timeZone?: string | undefined;
}

const EVERY = 60_000;
/** After so long without an answer it is asked again. */
const PATIENCE = 30_000;
const time = (value: string | number | Date) => new Date(value).getTime();
// A date from outside that nobody can read must not break the page.
const machine = (value: string | number | Date) =>
  Number.isFinite(time(value)) ? new Date(time(value)).toISOString() : undefined;

const icons = {
  up: CircleCheckIcon,
  degraded: CircleAlertIcon,
  partial: CircleXIcon,
  down: CircleXIcon,
  maintenance: WrenchIcon,
  none: CircleHelpIcon,
} as const;
const colours: Record<OverallStatus, string> = {
  up: "text-success",
  degraded: "text-warning",
  partial: "text-destructive",
  down: "text-destructive",
  maintenance: "text-info",
  none: "text-muted-foreground",
};

/** Does it work right now? One line worked out from the rows, then services and incidents. */
export function StatusPage({
  title = text.title,
  description = text.description,
  groups: ownGroups,
  incidents: ownIncidents,
  planned: ownPlanned,
  updatedAt: ownUpdated,
  staleAfter = 300_000,
  refresh,
  subscribe,
  labels: given,
  now,
  locale = ourLocale,
  timeZone,
  headingLevel,
  ...props
}: StatusPageProps) {
  const labels = { ...ourLabels, ...given };
  // A page with services of its own gets none of the sample's incidents: they would be read as its own.
  const isMadeUp = ownGroups === undefined && !refresh;
  const givenGroups = ownGroups ?? (isMadeUp ? ourGroups : []);
  const givenIncidents = ownIncidents ?? (isMadeUp ? ourIncidents : undefined);
  const planned = ownPlanned ?? (isMadeUp ? ourPlanned : []);
  // The sample stands still at its moment.
  const isSample = isMadeUp && ownUpdated === undefined;
  const givenUpdated = isSample ? ourUpdated : ownUpdated;
  const reader = useNow({
    every: "minute",
    now: now ?? (isSample ? ourUpdated : undefined),
    paused: isSample && now === undefined,
  });

  const [news, setNews] = useState<StatusNews>();
  // Newer figures from the app win over those that were fetched.
  const fetched =
    news && !(givenUpdated !== undefined && time(news.updatedAt) < time(givenUpdated))
      ? news
      : undefined;
  const groups = fetched?.groups ?? givenGroups;
  // Not handed over is not the same as none: then the page says nothing about them.
  const known = fetched?.incidents ?? givenIncidents;
  const incidents = known ?? [];
  const updatedAt = fetched ? fetched.updatedAt : givenUpdated;
  const age = useAge(updatedAt, reader, refresh !== undefined);
  // What nobody can read is no sign that it is fresh.
  const stale = Number.isNaN(age) || age > staleAfter;
  useNews(refresh, age > EVERY, setNews);

  const isOver = (work: StatusWork) => reader !== null && time(work.to) < reader;
  const isGoingOn = (work: StatusWork) =>
    reader !== null && time(work.from) <= reader && time(work.to) >= reader;
  const works = (fetched?.planned ?? planned).filter((work) => !isOver(work));
  const overall = overallOf(groups, incidents, labels.overall, works.some(isGoingOn));
  const Icon = icons[stale ? "none" : overall.status];
  const ago = () => {
    const format = new Intl.RelativeTimeFormat(locale, { numeric: "always" });
    const past = Math.floor(age / 60_000);
    return past < 90
      ? format.format(-past, "minute")
      : past < 48 * 60
        ? format.format(-Math.floor(past / 60), "hour")
        : format.format(-Math.floor(past / 1440), "day");
  };
  const count = new Intl.NumberFormat(locale);
  const percent = new Intl.NumberFormat(locale, {
    style: "percent",
    maximumFractionDigits: 2,
  });
  const list = new Intl.ListFormat(locale);
  const names = new Map(
    groups.flatMap(({ services }) => services.map(({ id, name }) => [id, name] as const)),
  );
  const named = (ids: readonly string[]) => list.format(ids.map((id) => names.get(id) ?? id));
  const moment = (value: string | number | Date) => (
    <LocalTime value={value} locale={locale} timeZone={timeZone} />
  );
  const stepOf = (status: string) =>
    Object.hasOwn(labels.incident, status) ? labels.incident[status] : status;
  const open = incidents.filter(({ status }) => status !== "resolved");
  const over = incidents.filter(({ status }) => status === "resolved");
  const Below = `h${(headingLevel ?? 2) + 2}` as "h4";

  // An incident may go while its line has the focus: that goes on to the heading above.
  const history = useRef<HTMLHeadingElement>(null);
  const inside = useRef(false);
  useLayoutEffect(() => {
    const { activeElement, body } = document;
    if (inside.current && (!activeElement || activeElement === body)) history.current?.focus();
  });

  const course = (incident: StatusPageIncident) => (
    <Timeline size="sm" className="mt-3">
      {incident.updates.map((update, i) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: two steps may have one moment. Counted from the first one, as new ones come before it.
        <TimelineItem key={incident.updates.length - i}>
          <TimelineMarker />
          <TimelineContent>
            <TimelineTitle>
              <bdi>{stepOf(update.status)}</bdi>
            </TimelineTitle>
            <TimelineTime dateTime={machine(update.at)}>{moment(update.at)}</TimelineTime>
            <p className="min-w-0 wrap-anywhere">
              <bdi>{update.text}</bdi>
            </p>
          </TimelineContent>
        </TimelineItem>
      ))}
    </Timeline>
  );

  const incident = (one: StatusPageIncident) => {
    const head = (
      <>
        <SectionItemTitle render={<Below />}>
          <bdi>{one.title}</bdi>
        </SectionItemTitle>
        <p className="mt-1 text-muted-foreground text-sm">
          <span className="font-medium">
            <bdi>{stepOf(one.status)}</bdi>
          </span>
          {" · "}
          {one.to === undefined ? (
            moment(one.from)
          ) : (
            <LocalTime start={one.from} end={one.to} locale={locale} timeZone={timeZone} />
          )}
          {one.services.length > 0 && (
            <>
              {" · "}
              <bdi suppressHydrationWarning>{labels.affected(named(one.services))}</bdi>
            </>
          )}
        </p>
      </>
    );
    return (
      <li key={one.id} className="min-w-0 rounded-xl border border-border p-4 wrap-anywhere">
        {head}
        {one.status === "resolved" ? (
          // The browser's own unfolding works without any script.
          <details className="mt-2">
            <summary
              suppressHydrationWarning
              className="min-h-6 cursor-pointer rounded-sm text-sm focus-visible:outline-2 focus-visible:outline-ring focus-visible:outline-solid"
            >
              {labels.course(one.updates.length, count.format(one.updates.length))}
            </summary>
            {course(one)}
          </details>
        ) : (
          course(one)
        )}
      </li>
    );
  };

  return (
    <Section headingLevel={headingLevel} {...props}>
      <SectionHeader className="mb-6">
        <SectionTitle>{title}</SectionTitle>
        {description && <SectionDescription>{description}</SectionDescription>}
      </SectionHeader>
      <div className="flex min-w-0 flex-col gap-10">
        <div
          data-slot="status-page-band"
          data-status={stale ? "stale" : overall.status}
          className={cn(
            "flex min-w-0 items-start gap-3 rounded-xl border-2 border-border p-4",
            stale && "bg-muted text-muted-foreground",
          )}
        >
          <Icon
            aria-hidden="true"
            className={cn("mt-1 size-6 shrink-0", !stale && colours[overall.status])}
          />
          <div className="min-w-0 wrap-anywhere">
            {/* Its words change with the state alone, so it speaks only then. */}
            <p role="status" className="font-semibold text-xl">
              {stale ? labels.stale : overall.text}
            </p>
            {(updatedAt !== undefined || stale) && (
              <p data-slot="status-page-age" className="text-sm" suppressHydrationWarning>
                {Number.isNaN(age) ? (
                  labels.noAge
                ) : stale ? (
                  <bdi suppressHydrationWarning>{labels.lastHeard(ago(), overall.text)}</bdi>
                ) : (
                  <>
                    {labels.updated} {moment(updatedAt ?? 0)}
                  </>
                )}
              </p>
            )}
          </div>
        </div>

        {groups.map((group) => (
          <div key={group.id} className="min-w-0">
            <SectionItemTitle className="mb-3">
              <bdi>{group.label}</bdi>
            </SectionItemTitle>
            <ul className="flex min-w-0 flex-col gap-5">
              {group.services.map((service) => {
                const status = knownStatus(service.status);
                const Mark = icons[status];
                const { days, uptime = Number.NaN } = service;
                return (
                  <li key={service.id} className="min-w-0">
                    <p className="mb-1 flex min-w-0 flex-wrap items-center justify-between gap-x-4 gap-y-1">
                      <span className="min-w-0 font-medium wrap-anywhere">
                        <bdi>{service.name}</bdi>
                      </span>
                      <span className="flex items-center gap-1.5 text-sm">
                        <Mark
                          aria-hidden="true"
                          className={cn(
                            "size-4 shrink-0",
                            stale ? "text-muted-foreground" : colours[status],
                          )}
                        />
                        {labels.states[status]}
                      </span>
                    </p>
                    <UptimeBar
                      items={days}
                      locale={locale}
                      statusLabels={labels.states as Record<UptimeStatus, string>}
                      // Of old figures the last day may not be today.
                      endLabel={stale ? days.at(-1)?.label : labels.bar.today}
                      noValueLabel={labels.bar.noData}
                      labels={labels.bar.words}
                      label={labels.days(service.name)}
                      uptimeText={
                        uptime >= 0 && uptime <= 100
                          ? labels.uptime(
                              percent.format(shareBelow(uptime) / 100),
                              days.length,
                              count.format(days.length),
                            )
                          : undefined
                      }
                    />
                  </li>
                );
              })}
            </ul>
          </div>
        ))}

        {known && (
          // biome-ignore lint/a11y/noStaticElementInteractions: it only notes where the focus is.
          <div
            className="min-w-0"
            onFocus={() => {
              inside.current = true;
            }}
            onBlur={(event: FocusEvent<HTMLElement>) => {
              // The window was left, and not what is in it.
              if (document.activeElement === event.target) return;
              inside.current = event.currentTarget.contains(event.relatedTarget);
            }}
          >
            <SectionItemTitle ref={history} tabIndex={-1} className="mb-3">
              {labels.incidents}
            </SectionItemTitle>
            {incidents.length === 0 ? (
              <p className="text-muted-foreground">{labels.noIncidents}</p>
            ) : (
              <ul className="flex min-w-0 flex-col gap-3">{[...open, ...over].map(incident)}</ul>
            )}
          </div>
        )}

        {works.length > 0 && (
          <div className="min-w-0">
            <SectionItemTitle className="mb-3">{labels.planned}</SectionItemTitle>
            <ul className="flex min-w-0 flex-col gap-3">
              {works.map((work) => (
                <li
                  key={work.id}
                  className="min-w-0 rounded-xl border border-border p-4 wrap-anywhere"
                >
                  <p className="font-medium">
                    <bdi>{work.title}</bdi>
                  </p>
                  <p className="text-muted-foreground text-sm">
                    {isGoingOn(work) && (
                      <>
                        <span className="font-medium text-foreground">{labels.goingOn}</span>
                        {" · "}
                      </>
                    )}
                    <LocalTime
                      start={work.from}
                      end={work.to}
                      locale={locale}
                      timeZone={timeZone}
                    />
                    {work.services.length > 0 && (
                      <>
                        {" · "}
                        <bdi suppressHydrationWarning>{labels.affected(named(work.services))}</bdi>
                      </>
                    )}
                  </p>
                </li>
              ))}
            </ul>
          </div>
        )}

        {subscribe && (
          <div className="min-w-0">
            <SectionItemTitle className="mb-3">{labels.tell}</SectionItemTitle>
            {subscribe}
          </div>
        )}
      </div>
    </Section>
  );
}

/** What passes for the moment of the figures: nobody has news from later than when it came. */
interface Heard {
  value: number | undefined;
  at: number | null;
}

/**
 * How old the figures are in milliseconds, or `NaN` where nobody can read when they were made. A
 * server's clock may be ahead: its news is as old as it has been here. Without a moment of their own
 * they are as old as the page, but only where newer ones should have come.
 */
function useAge(
  updatedAt: string | number | Date | undefined,
  reader: number | null,
  isAsked: boolean,
): number {
  const value = updatedAt === undefined ? undefined : time(updatedAt);
  const [heard, setHeard] = useState<Heard>({ value, at: reader });
  const isSame = Object.is(heard.value, value);
  if (!isSame || (heard.at === null && reader !== null)) setHeard({ value, at: reader });
  if (value === undefined && !isAsked) return 0;
  const came = isSame ? heard.at : reader;
  if (reader === null || came === null) return Number.isNaN(value) ? Number.NaN : 0;
  return Math.max(0, reader - Math.min(value ?? came, came));
}

/** Asks `refresh` for newer figures: one question at a time, and only while the page is seen. */
function useNews(
  refresh: StatusPageProps["refresh"],
  isOld: boolean,
  tell: (change: (last: StatusNews | undefined) => StatusNews) => void,
) {
  const visible = usePageVisible();
  const latest = useRef({ refresh, isOld });
  const ask = useRef<() => unknown>(null);
  /** When it was asked last. Two reasons to ask may fall into one moment. */
  const asked = useRef(0);
  useEffect(() => {
    latest.current = { refresh, isOld };
  });
  const can = refresh !== undefined;
  useEffect(() => {
    if (!can || !visible) return;
    let current: AbortController | undefined;
    const run = async () => {
      if (current || Date.now() - asked.current < EVERY / 2) return;
      asked.current = Date.now();
      const controller = new AbortController();
      current = controller;
      const end = () => {
        clearTimeout(patience);
        if (current === controller) current = undefined;
      };
      // One that never answers must not be the last question.
      const patience = setTimeout(() => {
        controller.abort();
        end();
      }, PATIENCE);
      try {
        const next = await latest.current.refresh?.(controller.signal);
        // A server in trouble may answer with something else.
        if (!controller.signal.aborted && Array.isArray(next?.groups)) {
          // Another server, or a cache, may know less than the one before.
          tell((last) => (last && time(next.updatedAt) < time(last.updatedAt) ? last : next));
        }
      } catch {
        // The old figures stay, and after a while the band says that they are old.
      }
      end();
    };
    ask.current = run;
    // Whoever comes back to the page doesn't wait a minute for it.
    if (latest.current.isOld) void run();
    const timer = setInterval(run, EVERY);
    return () => {
      clearInterval(timer);
      ask.current = null;
      if (!current) return;
      current.abort();
      // It brought nothing, so the next one needn't wait.
      asked.current = 0;
    };
  }, [can, visible, tell]);
  // Nor does whoever got an old copy of it.
  useEffect(() => {
    if (isOld) ask.current?.();
  }, [isOld]);
}
