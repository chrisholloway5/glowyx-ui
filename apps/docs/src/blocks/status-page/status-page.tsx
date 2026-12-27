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
import { type ReactNode, useEffect, useRef, useState } from "react";
import {
  groups as ourGroups,
  incidents as ourIncidents,
  labels as ourLabels,
  locale as ourLocale,
  planned as ourPlanned,
  type StatusGroup,
  type StatusPageIncident,
  type StatusWork,
  text,
} from "./status-page-data";
import { type OverallStatus, overallOf, shareBelow } from "./status-page-rules";

export interface StatusNews {
  groups: readonly StatusGroup[];
  incidents: readonly StatusPageIncident[];
  updatedAt: string | number | Date;
}

export interface StatusPageProps extends Omit<SectionProps, "title" | "children"> {
  title?: ReactNode;
  description?: ReactNode;
  groups?: readonly StatusGroup[] | undefined;
  incidents?: readonly StatusPageIncident[] | undefined;
  planned?: readonly StatusWork[] | undefined;
  /** When your server last looked. Without it nothing counts as old. */
  updatedAt?: string | number | Date | undefined;
  /** After how many milliseconds without news the answer counts as old. Default 300,000. */
  staleAfter?: number | undefined;
  /** Brings newer figures, every minute while the page is looked at. */
  refresh?: ((signal: AbortSignal) => Promise<StatusNews>) | undefined;
  /** What people can sign up with, under "Tell me". */
  subscribe?: ReactNode | undefined;
  labels?: Partial<typeof ourLabels> | undefined;
  now?: Date | number | undefined;
  locale?: string | undefined;
  timeZone?: string | undefined;
}

const EVERY = 60_000;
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
  groups: givenGroups = ourGroups,
  incidents: givenIncidents = ourIncidents,
  planned = ourPlanned,
  updatedAt: givenUpdated,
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
  const news = useNews(refresh);
  // Newer figures from the app win over those that were fetched.
  const fetched =
    news && (givenUpdated === undefined || time(news.updatedAt) >= time(givenUpdated))
      ? news
      : undefined;
  const groups = fetched?.groups ?? givenGroups;
  const incidents = fetched?.incidents ?? givenIncidents;
  const updatedAt = fetched?.updatedAt ?? givenUpdated;

  const reader = useNow({ every: "minute", now });
  const age = updatedAt === undefined || reader === null ? 0 : reader - time(updatedAt);
  const stale = age > staleAfter;
  const overall = overallOf(groups, incidents, labels.overall);
  const Icon = icons[overall.status];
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
  const open = incidents.filter(({ status }) => status !== "resolved");
  const over = incidents.filter(({ status }) => status === "resolved");

  const course = (incident: StatusPageIncident) => (
    <Timeline size="sm" className="mt-3">
      {incident.updates.map((update) => (
        <TimelineItem key={time(update.at)}>
          <TimelineMarker />
          <TimelineContent>
            <TimelineTitle>
              <bdi>{labels.incident[update.status] ?? update.status}</bdi>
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
        <SectionItemTitle>
          <bdi>{one.title}</bdi>
        </SectionItemTitle>
        <p className="mt-1 text-muted-foreground text-sm">
          <span className="font-medium">
            <bdi>{labels.incident[one.status] ?? one.status}</bdi>
          </span>
          {" · "}
          {moment(one.from)}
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
              {one.updates.length === 1
                ? labels.courseOne
                : labels.course(count.format(one.updates.length))}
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
              {overall.text}
            </p>
            {updatedAt !== undefined && (
              <p data-slot="status-page-age" className="text-sm" suppressHydrationWarning>
                {stale ? (
                  <bdi suppressHydrationWarning>{labels.lastHeard(ago())}</bdi>
                ) : (
                  <>
                    {labels.updated} {moment(updatedAt)}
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
                const Mark = icons[service.status];
                return (
                  <li key={service.id} className="min-w-0">
                    <p className="mb-1 flex min-w-0 flex-wrap items-center justify-between gap-x-4 gap-y-1">
                      <span className="min-w-0 font-medium wrap-anywhere">
                        <bdi>{service.name}</bdi>
                      </span>
                      <span className="flex items-center gap-1.5 text-sm">
                        <Mark
                          aria-hidden="true"
                          className={cn("size-4 shrink-0", colours[service.status])}
                        />
                        {labels.states[service.status]}
                      </span>
                    </p>
                    <UptimeBar
                      items={service.days}
                      locale={locale}
                      statusLabels={labels.states as Record<UptimeStatus, string>}
                      startLabels={{
                        sm: labels.bar.start30,
                        md: labels.bar.start60,
                        lg: labels.bar.start90,
                      }}
                      endLabel={labels.bar.today}
                      noValueLabel={labels.bar.noData}
                      labels={labels.bar.words}
                      label={labels.days(service.name)}
                      uptimeText={
                        service.uptime === undefined
                          ? undefined
                          : labels.uptime(percent.format(shareBelow(service.uptime) / 100))
                      }
                    />
                  </li>
                );
              })}
            </ul>
          </div>
        ))}

        <div className="min-w-0">
          <SectionItemTitle className="mb-3">{labels.incidents}</SectionItemTitle>
          {incidents.length === 0 ? (
            <p className="text-muted-foreground">{labels.noIncidents}</p>
          ) : (
            <ul className="flex min-w-0 flex-col gap-3">{[...open, ...over].map(incident)}</ul>
          )}
        </div>

        {planned.length > 0 && (
          <div className="min-w-0">
            <SectionItemTitle className="mb-3">{labels.planned}</SectionItemTitle>
            <ul className="flex min-w-0 flex-col gap-3">
              {planned.map((work) => (
                <li
                  key={work.id}
                  className="min-w-0 rounded-xl border border-border p-4 wrap-anywhere"
                >
                  <p className="font-medium">
                    <bdi>{work.title}</bdi>
                  </p>
                  <p className="text-muted-foreground text-sm">
                    <LocalTime
                      start={work.from}
                      end={work.to}
                      locale={locale}
                      timeZone={timeZone}
                    />
                    {" · "}
                    <bdi suppressHydrationWarning>{labels.affected(named(work.services))}</bdi>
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

/** The figures that `refresh` brought last: one question at a time, only while the page is seen. */
function useNews(refresh: StatusPageProps["refresh"]) {
  const [news, setNews] = useState<StatusNews>();
  const visible = usePageVisible();
  const ask = useRef(refresh);
  useEffect(() => {
    ask.current = refresh;
  });
  const can = refresh !== undefined;
  useEffect(() => {
    if (!can || !visible) return;
    let controller: AbortController | undefined;
    let busy = false;
    const run = async () => {
      if (busy) return;
      busy = true;
      controller = new AbortController();
      const { signal } = controller;
      try {
        const next = await ask.current?.(signal);
        if (next && !signal.aborted) setNews(next);
      } catch {
        // The old figures stay, and after a while the band says that they are old.
      }
      busy = false;
    };
    const timer = setInterval(run, EVERY);
    return () => {
      clearInterval(timer);
      controller?.abort();
    };
  }, [can, visible]);
  return news;
}
