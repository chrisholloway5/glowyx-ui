"use client";

import { cn } from "cn";
import {
  BarList,
  Button,
  buttonVariants,
  Callout,
  CalloutActions,
  CalloutContent,
  CalloutTitle,
  type FormResult,
  formatMoney,
  InlineMessage,
  LineChart,
  Meter,
  PeriodStepper,
  PeriodStepperRow,
  SegmentedControl,
  SegmentedControlItem,
  SettingsPanel,
  SettingsPanelBody,
  SettingsPanelDescription,
  SettingsPanelHeader,
  SettingsPanelTitle,
  Skeleton,
  toMinor,
} from "glowyx-ui";
import {
  type ComponentPropsWithoutRef,
  type ReactNode,
  useEffect,
  useId,
  useRef,
  useState,
} from "react";
import {
  type Limits,
  type Metered,
  currency as ourCurrency,
  firstMonth as ourFirstMonth,
  labels as ourLabels,
  limits as ourLimits,
  locale as ourLocale,
  planHref as ourPlanHref,
  timeZone as ourTimeZone,
  usage as ourUsage,
  type Quota,
  type UsageMonth,
} from "./settings-usage-data";
import { LimitsPanel } from "./settings-usage-limits";
import { pretend } from "./settings-usage-sample";

interface Options {
  /** Aborted once nobody waits for the answer. */
  signal: AbortSignal;
}

export interface UsageActions {
  /** The numbers of another month, "2026-05". `null` when nothing was counted in it. */
  loadMonth: (month: string, options: Options) => Promise<UsageMonth | null>;
  /** Saves both, and holds the stop from then on. What the server keeps instead may come back as `data`. */
  saveLimits: (
    limits: Limits,
    options: Options,
    // biome-ignore lint/suspicious/noConfusingVoidType: a function that returns nothing is a success
  ) => Promise<FormResult<Partial<Limits>> | void>;
}

export interface SettingsUsageProps
  extends Omit<ComponentPropsWithoutRef<"div">, "children" | "title"> {
  /** The month that is running now. `null` while nothing has been counted yet. */
  usage?: UsageMonth | null;
  /** The first month there are numbers for: "2026-04". */
  firstMonth?: string;
  /** `null` leaves the panel out, as for somebody who may look and not decide. */
  limits?: Limits | null;
  /** Without them the section says that it is a sample. */
  actions?: UsageActions;
  /** Where the plan is changed. `null` for somebody who can't. */
  planHref?: string | null;
  currency?: string;
  timeZone?: string;
  /** The level of the titles. */
  headingLevel?: 2 | 3 | 4;
  labels?: Partial<typeof ourLabels>;
  locale?: string;
}

/** From here on it is close to the limit. */
const NEAR = 0.8;
/** A forecast from fewer days says more about the weekend than about the month. */
const LEAST_DAYS = 5;

const breaks = "wrap-anywhere h-auto min-h-8 max-w-full whitespace-normal";

const lastDayOf = (month: string) => {
  const [year = 0, number = 1] = month.split("-").map(Number);
  return new Date(Date.UTC(year, number, 0)).toISOString().slice(0, 10);
};

/** How much of the plan is used, by whom, when it starts again, and what happens at the limit. */
export function SettingsUsage({
  usage: given = ourUsage,
  firstMonth = ourFirstMonth,
  limits: givenLimits = ourLimits,
  actions,
  planHref = ourPlanHref,
  currency = ourCurrency,
  timeZone = ourTimeZone,
  headingLevel = 2,
  labels: ownLabels,
  locale = ourLocale,
  className,
  ...props
}: SettingsUsageProps) {
  const labels = { ...ourLabels, ...ownLabels };
  const Heading = `h${headingLevel}` as "h2";
  const { loadMonth, saveLimits } = actions ?? pretend;

  // What was saved here counts for all of the page, until it hands in other limits than before.
  const handed = JSON.stringify(givenLimits && [givenLimits.tellAt, givenLimits.stopAt]);
  const [saved, setSaved] = useState<{ of: string; is: Limits }>();
  const isOwn = saved?.of === handed;
  const limits = isOwn ? saved.is : givenLimits;
  const isReached = (stopAt: string) => {
    if (!given || given.metered.extra === null) return false;
    const { used, included, extra } = given.metered;
    const isAbove = included === null ? toMinor(extra, currency) > 0 : used >= included;
    return isAbove && toMinor(extra, currency) >= toMinor(stopAt, currency);
  };
  // Your server hasn't counted with a stop that was set, raised or taken away here just now.
  const present =
    given && isOwn && given.metered.extra !== null && limits?.stopAt !== givenLimits?.stopAt
      ? {
          ...given,
          metered: {
            ...given.metered,
            isStopped: Boolean(limits?.stopAt && isReached(limits.stopAt)),
          },
        }
      : given;

  /** Another month than the present one, and what is known of it. */
  const [chosen, setChosen] = useState<string>();
  const [loaded, setLoaded] = useState<Readonly<Record<string, UsageMonth | null>>>({});
  const [status, setStatus] = useState<"loading" | "failed" | "again">();
  const request = useRef<AbortController | null>(null);
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => () => request.current?.abort(), []);

  const isNow = chosen === undefined || chosen === given?.month;
  const month = isNow ? given?.month : chosen;
  const usage = isNow ? present : loaded[chosen];

  const load = async (next: string, isAgain = false) => {
    // Only the month that was asked for last may answer.
    request.current?.abort();
    const own = new AbortController();
    request.current = own;
    setStatus(isAgain ? "again" : "loading");
    try {
      const answer = await loadMonth(next, { signal: own.signal });
      if (own.signal.aborted) return;
      setLoaded((all) => ({ ...all, [next]: answer }));
      setStatus(undefined);
    } catch (error) {
      if (own.signal.aborted) return;
      console.error(error);
      setStatus("failed");
    }
  };
  const choose = (next: string) => {
    request.current?.abort();
    // The present one by no name, so that the next month takes its place when it begins.
    setChosen(next === given?.month ? undefined : next);
    setStatus(next === given?.month || next in loaded ? undefined : "loading");
  };

  // The button to try again goes with the month's arrival, and the focus would be nowhere.
  const hadButton = useRef(false);
  const hasButton = status === "failed" || status === "again";
  useEffect(() => {
    if (hadButton.current && !hasButton && document.activeElement === document.body) {
      root.current?.querySelector<HTMLElement>("[data-usage-title]")?.focus();
    }
    hadButton.current = hasButton;
  }, [hasButton]);

  const count = (value: number) => new Intl.NumberFormat(locale).format(value);
  const money = (sum: string) => formatMoney(sum, { currency, locale });
  const day = (date: string) =>
    new Intl.DateTimeFormat(locale, { dateStyle: "long", timeZone: "UTC" }).format(new Date(date));
  const monthName = (value: string) =>
    new Intl.DateTimeFormat(locale, { month: "long", year: "numeric", timeZone: "UTC" }).format(
      new Date(`${value}-01`),
    );
  const moment = (time: string) =>
    new Intl.DateTimeFormat(locale, { dateStyle: "long", timeStyle: "short", timeZone }).format(
      new Date(time),
    );
  const amountOf = ({ used, included, unit }: Quota) =>
    labels.usedOf(count(used), included === null ? null : count(included), unit);

  const title = (words: ReactNode) => (
    <SettingsPanelTitle
      render={<Heading />}
      className="wrap-anywhere"
      tabIndex={-1}
      data-usage-title=""
      suppressHydrationWarning
    >
      {words}
    </SettingsPanelTitle>
  );

  const metered = usage?.metered;
  const isOver = Boolean(metered && metered.included !== null && metered.used > metered.included);
  const again = metered?.startsAgain ? day(metered.startsAgain) : null;

  return (
    <div
      {...props}
      ref={root}
      className={cn(
        "wrap-break-word mx-auto flex w-full min-w-0 max-w-3xl flex-col gap-6 text-foreground",
        className,
      )}
    >
      {given && month && (
        <div className="flex min-w-0 flex-col gap-2">
          <PeriodStepper
            variant="joined"
            size="sm"
            value={month}
            min={firstMonth}
            max={given.month}
            timeZone={timeZone}
            locale={locale}
            labels={labels.month}
            format={(value) =>
              value === given.month ? labels.soFarIn(monthName(value)) : monthName(value)
            }
            onValueChange={choose}
            onValueCommitted={(next) => {
              if (next !== given.month && !(next in loaded)) void load(next);
            }}
          >
            <PeriodStepperRow />
            {/* The server says which month is running, not the clock of the reader. */}
            <Button
              variant="ghost"
              size="sm"
              disabled={isNow}
              focusableWhenDisabled
              onClick={() => choose(given.month)}
              className={breaks}
            >
              {labels.thisMonth}
            </Button>
          </PeriodStepper>
          {usage && (
            <p className="px-1 text-pretty text-muted-foreground text-sm" suppressHydrationWarning>
              {labels.counted(usage.countedUntil && moment(usage.countedUntil))}
            </p>
          )}
        </div>
      )}
      <p role="status" className="sr-only">
        {!isNow &&
          (status
            ? status !== "failed" && labels.loading
            : metered && `${labels.title(monthName(chosen))}: ${amountOf(metered)}`)}
      </p>

      {hasButton && (
        <Callout tone="error" toneLabel={labels.error} role="alert">
          <CalloutTitle>{labels.noAnswer}</CalloutTitle>
          <CalloutActions>
            <Button
              size="sm"
              variant="outline"
              loading={status === "again"}
              onClick={() => month && load(month, true)}
              className={breaks}
            >
              {labels.again}
            </Button>
          </CalloutActions>
        </Callout>
      )}
      {status === "loading" && !isNow && month && (
        <SettingsPanel aria-busy="true">
          <SettingsPanelHeader>{title(labels.title(monthName(month)))}</SettingsPanelHeader>
          <SettingsPanelBody className="gap-3">
            <Skeleton className="h-4 w-56 max-w-full" />
            <Skeleton className="h-2 w-full" />
            <Skeleton className="h-64 w-full" />
          </SettingsPanelBody>
        </SettingsPanel>
      )}
      {!status && !usage && (
        <SettingsPanel>
          <SettingsPanelHeader>
            {title(month ? labels.title(monthName(month)) : labels.nothing)}
            <SettingsPanelDescription>
              {given ? labels.none : labels.noneYet}
            </SettingsPanelDescription>
          </SettingsPanelHeader>
        </SettingsPanel>
      )}

      {usage && metered && (
        <>
          {isNow && metered.isStopped ? (
            <Callout tone="error" toneLabel={labels.warning}>
              <CalloutTitle>{labels.stopped(metered.unit)}</CalloutTitle>
              <CalloutContent suppressHydrationWarning>
                {metered.extra !== null && limits?.stopAt && labels.stoppedAt(money(limits.stopAt))}{" "}
                {labels.stoppedText(again)}
              </CalloutContent>
              {planHref && <PlanLink href={planHref}>{labels.changePlan}</PlanLink>}
            </Callout>
          ) : (
            isOver &&
            isNow &&
            metered.included !== null &&
            metered.extra !== null && (
              <Callout tone="warning" toneLabel={labels.warning}>
                <CalloutTitle>{labels.over(count(metered.included), metered.unit)}</CalloutTitle>
                <CalloutContent suppressHydrationWarning>
                  {labels.overText(money(metered.extra), again)}
                </CalloutContent>
                {planHref && <PlanLink href={planHref}>{labels.changePlan}</PlanLink>}
              </Callout>
            )
          )}

          <SettingsPanel id="usage">
            <SettingsPanelHeader>{title(labels.title(monthName(usage.month)))}</SettingsPanelHeader>
            <SettingsPanelBody className="@container">
              <ul className="grid min-w-0 grid-cols-1 gap-x-8 gap-y-6 @md:grid-cols-2 @2xl:grid-cols-3">
                {[metered, ...usage.others].map((quota) => (
                  <QuotaItem
                    key={quota.id}
                    quota={quota}
                    words={amountOf(quota)}
                    isNow={isNow}
                    when={
                      isNow &&
                      (quota.startsAgain
                        ? labels.startsAgain(day(quota.startsAgain))
                        : quota.included !== null && labels.stays)
                    }
                    labels={labels}
                  />
                ))}
              </ul>
            </SettingsPanelBody>
          </SettingsPanel>

          <SettingsPanel>
            <SettingsPanelHeader>
              {title(metered.label)}
              {/* What is refused doesn't go on at any pace, and the notice above says so. */}
              {!(isNow && metered.isStopped) && (
                <SettingsPanelDescription suppressHydrationWarning>
                  <Outlook
                    {...{ usage, isNow, count, money, day, labels }}
                    stopAt={limits?.stopAt ?? null}
                    isBeyond={(extra, stop) => toMinor(extra, currency) > toMinor(stop, currency)}
                  />
                </SettingsPanelDescription>
              )}
            </SettingsPanelHeader>
            <SettingsPanelBody>
              <DayChart {...{ usage, count, labels, locale }} />
            </SettingsPanelBody>
          </SettingsPanel>

          {metered.by.length > 0 && metered.used > 0 && (
            <UsedByPanel
              key={usage.month}
              title={title(labels.by)}
              {...{ metered, labels, locale }}
            />
          )}
        </>
      )}

      {limits && (
        <LimitsPanel
          limits={limits}
          onSave={saveLimits}
          unit={given?.metered.unit ?? ""}
          // A plan that ends at its limit has nothing on top to stop.
          canStop={given?.metered.extra !== null}
          spent={given?.metered.extra ?? "0"}
          isReached={isReached}
          onSaved={(is) => setSaved({ of: handed, is })}
          isSample={actions === undefined}
          {...{ currency, labels, locale, Heading }}
        />
      )}
    </div>
  );
}

function PlanLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <CalloutActions>
      <a href={href} className={cn(buttonVariants({ variant: "outline", size: "sm" }), breaks)}>
        {children}
      </a>
    </CalloutActions>
  );
}

interface QuotaItemProps {
  quota: Quota;
  /** "8,240 of 10,000 requests". */
  words: string;
  /** Nothing comes close any more in a month that is over. */
  isNow: boolean;
  when: ReactNode;
  labels: typeof ourLabels;
}

/** One limit, in numbers. Per cent alone would frighten at 9 of 9 seats, and hide 1,760 requests. */
function QuotaItem({ quota, words, isNow, when, labels }: QuotaItemProps) {
  const id = useId();
  const { label, used, included, note } = quota;
  const share = included === null ? 0 : included > 0 ? used / included : used > 0 ? 2 : 1;
  const state =
    share > 1
      ? "over"
      : !isNow
        ? undefined
        : share === 1
          ? "full"
          : share >= NEAR
            ? "near"
            : undefined;
  return (
    <li className="flex min-w-0 flex-col gap-2 text-sm">
      <p id={id} className="wrap-anywhere text-muted-foreground">
        {label}
      </p>
      <p className="wrap-anywhere font-semibold text-base tabular-nums" suppressHydrationWarning>
        {words}
      </p>
      {included !== null && (
        <Meter
          aria-labelledby={id}
          value={Math.min(share, 1)}
          max={1}
          tone={state === "over" || state === "near" ? "warning" : "brand"}
          getAriaValueText={() => words}
        />
      )}
      {state && (
        <InlineMessage size="md" tone={state === "full" ? "info" : "warning"} toneLabel={null}>
          {labels.states[state]}
        </InlineMessage>
      )}
      <p className="text-pretty text-muted-foreground" suppressHydrationWarning>
        {note} {when}
      </p>
    </li>
  );
}

interface OutlookProps {
  usage: UsageMonth;
  isNow: boolean;
  stopAt: string | null;
  isBeyond: (extra: string, stop: string) => boolean;
  count: (value: number) => string;
  money: (sum: string) => string;
  day: (date: string) => string;
  labels: typeof ourLabels;
}

/** Where the month is heading, or how it ended, in a sentence and in money. */
function Outlook({ usage, isNow, stopAt, isBeyond, count, money, day, labels }: OutlookProps) {
  const { month, metered } = usage;
  const { used, included, unit, forecast, extra, days } = metered;
  const above = (value: number) => (included === null ? 0 : Math.max(0, value - included));

  if (!isNow) {
    const more = above(used);
    return (
      <>
        {labels.total(count(used), unit)}{" "}
        {included !== null &&
          (more === 0
            ? labels.totalWithin
            : extra !== null && labels.totalOver(count(more), money(extra)))}
      </>
    );
  }
  if (days.length < LEAST_DAYS || !forecast) return labels.tooEarly;
  const more = above(forecast.used);
  let end: string | false = included !== null && labels.forecastWithin;
  if (more > 0) {
    if (forecast.extra === null) end = labels.forecastEnds(count(more));
    else if (stopAt !== null && isBeyond(forecast.extra, stopAt)) {
      end = labels.forecastStops(money(stopAt));
    } else end = labels.forecastOver(count(more), money(forecast.extra));
  }
  return (
    <>
      {labels.forecast(count(forecast.used), unit, day(lastDayOf(month)))} {end}
    </>
  );
}

interface DayChartProps {
  usage: UsageMonth;
  count: (value: number) => string;
  labels: typeof ourLabels;
  locale: string;
}

/** The sum of the month grows day by day towards the line of what is included. */
function DayChart({ usage, count, labels, locale }: DayChartProps) {
  const { month, metered } = usage;
  const { days, included, forecast, unit, isStopped } = metered;
  const rows: { day: string; used: number }[] = [];
  for (const used of days) {
    rows.push({
      day: `${month}-${String(rows.length + 1).padStart(2, "0")}`,
      used: (rows.at(-1)?.used ?? 0) + used,
    });
  }
  const end = lastDayOf(month);
  const hasForecast =
    forecast !== null && !isStopped && rows.length >= LEAST_DAYS && rows.at(-1)?.day !== end;
  return (
    <LineChart
      data={hasForecast ? [...rows, { day: end, used: forecast.used }] : rows}
      index="day"
      indexScale="time"
      curve="linear"
      series={[
        {
          key: "used",
          label: labels.soFar,
          area: true,
          ...(hasForecast && { forecastFrom: end }),
        },
      ]}
      annotations={
        included === null
          ? []
          : [
              {
                type: "line",
                axis: "value",
                at: included,
                label: `${labels.included}: ${count(included)}`,
              },
            ]
      }
      label={labels.chart(unit)}
      indexLabel={labels.day}
      forecastLabel={labels.forecastWord}
      noValueLabel={labels.noValue}
      emptyLabel={labels.none}
      summary={false}
      timeZone="UTC"
      locale={locale}
      className="w-full"
    />
  );
}

interface UsedByPanelProps {
  metered: Metered;
  title: ReactNode;
  labels: typeof ourLabels;
  locale: string;
}

/** The largest first, and at the end what none of them has used, so that the shares add up. */
function UsedByPanel({ metered, title, labels, locale }: UsedByPanelProps) {
  const { by, used } = metered;
  const [chosen, setChosen] = useState(by[0]?.id);
  const list = by.find(({ id }) => id === chosen) ?? by[0];
  if (!list) return null;
  const rows = [...list.rows].sort((one, other) => other.used - one.used);
  const rest = used - rows.reduce((sum, row) => sum + row.used, 0);
  return (
    <SettingsPanel>
      <SettingsPanelHeader>
        {title}
        <SettingsPanelDescription>{labels.share}</SettingsPanelDescription>
      </SettingsPanelHeader>
      <SettingsPanelBody className="gap-4">
        {by.length > 1 && (
          <SegmentedControl
            size="sm"
            aria-label={labels.showBy}
            value={list.id}
            onValueChange={setChosen}
            className="max-w-full"
          >
            {by.map(({ id, label }) => (
              <SegmentedControlItem key={id} value={id}>
                {label}
              </SegmentedControlItem>
            ))}
          </SegmentedControl>
        )}
        <BarList
          label={list.label}
          data={[
            ...rows.map(({ name, used: value, href }) => ({ name, value, ...(href && { href }) })),
            ...(rest > 0
              ? [{ name: labels.rest, value: rest, color: "var(--muted-foreground)" }]
              : []),
          ]}
          sort="none"
          scale={used}
          share
          moreLabel={labels.more}
          fewerLabel={labels.fewer}
          noValueLabel={labels.noValue}
          locale={locale}
        />
      </SettingsPanelBody>
    </SettingsPanel>
  );
}
