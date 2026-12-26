"use client";

import { cn } from "cn";
import {
  AreaChart,
  ChartLegend,
  ChartPanel,
  ChartPanelContent,
  ChartPanelDescription,
  ChartPanelFooter,
  ChartPanelHeader,
  type ChartPanelProps,
  ChartPanelStat,
  ChartPanelTitle,
  ChartTable,
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
  formatDate,
  LineChart,
  Link,
  SegmentedControl,
  SegmentedControlItem,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  StackedBarChart,
  StatChange,
  StatValue,
  weekStartOf,
} from "glowyx-ui";
import { ChevronDownIcon } from "lucide-react";
import { type ComponentPropsWithoutRef, type ReactNode, useState } from "react";
import {
  format as ourFormat,
  labels as ourLabels,
  link as ourLink,
  locale as ourLocale,
  trend as ourTrend,
  weekStart as ourWeekStart,
  type Trend,
  text,
} from "./panel-trend-data";
import {
  alike,
  changeOf,
  type Layer,
  layersOf,
  type Step,
  stepsOf,
  stretchesOf,
  sum,
  usualStep,
} from "./panel-trend-rows";

export interface PanelTrendProps
  extends Omit<ComponentPropsWithoutRef<"div">, "title" | "children"> {
  title?: ReactNode;
  /** Which time it covers. */
  period?: ReactNode;
  /** The names of the two lines: this time, and the one it is compared with. */
  current?: string;
  previous?: string;
  /** Follows the change of the total. */
  comparison?: ReactNode;
  /** `null` where there is none. Left out, the sample shows, but never while it loads or after an error. */
  trend?: Trend | null;
  format?: Intl.NumberFormatOptions;
  /** Whether more of it is good. It colours the change. */
  good?: "up" | "down" | "neither";
  /** The `id` of the split it begins with. */
  defaultSplit?: string;
  /** Default: days up to a month, weeks up to half a year, and months. */
  defaultStep?: Step;
  /** On which day a week begins, 0 for Sunday. Default that of the data file; `undefined` there is the language's. */
  weekStart?: number;
  link?: { label: string; href: string } | null;
  /** `refreshing` leaves the last figures in place. */
  status?: ChartPanelProps["status"];
  /** Loads the figures again after an error. The button works until a promise that this returns is settled. */
  onRetry?: () => unknown;
  headingLevel?: 2 | 3 | 4;
  labels?: Partial<typeof ourLabels>;
  /** The language of the numbers and dates. */
  locale?: string;
}

/** A change below this is left out of the sentence at the foot: every figure moves a little. */
const WORTH_SAYING = 0.05;
/** Up to so many steps the parts stand in bars, as each is a sum of its own. Of more, areas show the way. */
const BARS = 16;

/** No split. An empty text would look like a choice that is still to be made. */
const none = "-";

const nothing: Trend = { start: "2026-01-01", values: [] };

type Row = { name: string } & Record<string, string | number | null>;

/** One chart over time, its total, and what the total is made of. */
export function PanelTrend({
  title = text.title,
  period = text.period,
  current = text.current,
  previous = text.previous,
  comparison = text.comparison,
  trend: givenTrend,
  format = ourFormat,
  locale = ourLocale,
  good = "neither",
  defaultSplit,
  defaultStep,
  weekStart = ourWeekStart ?? weekStartOf(locale),
  link = ourLink,
  status = "ready",
  onRetry,
  headingLevel = 2,
  labels: ownLabels,
  className,
  ...props
}: PanelTrendProps) {
  const labels = { ...ourLabels, ...ownLabels };
  const trend = (givenTrend === undefined && status === "ready" ? ourTrend : givenTrend) ?? nothing;
  const [splitId, setSplit] = useState(defaultSplit ?? none);
  const [chosenStep, setStep] = useState(defaultStep);
  const [asShares, setAsShares] = useState(false);
  /** By their ids, as newer figures may put the parts in another order. */
  const [hiddenIds, setHiddenIds] = useState<readonly string[]>([]);

  const steps = stepsOf(trend);
  // Other figures may not have the step that was chosen for the last ones.
  const step = chosenStep && steps.includes(chosenStep) ? chosenStep : usualStep(trend);
  const { splits = [] } = trend;
  const split = splits.find(({ id }) => id === splitId);

  const stretches = stretchesOf(trend, step, weekStart);
  const hasCut = stretches.some(({ isCut }) => isCut);
  const hasYears = stretches[0]?.day.slice(0, 4) !== stretches.at(-1)?.day.slice(0, 4);
  const names = stretches.map(({ day, isCut }) => {
    const name = formatDate(day, {
      locale,
      parts: {
        month: "short",
        ...(step !== "month" && { day: "numeric" }),
        ...(hasYears && { year: "numeric" }),
      },
    });
    return isCut ? labels.cut(name) : name;
  });

  const total = sum(trend.values);
  const isEmpty = total === null;
  const known = status === "ready" && isEmpty ? "empty" : status;
  const [comparable, earlier] = alike(trend.values, trend.before);
  const number = new Intl.NumberFormat(locale, format);
  const percent = new Intl.NumberFormat(locale, { style: "percent", maximumFractionDigits: 1 });

  const { layers, others } = split
    ? layersOf(split.parts, trend.values, { other: labels.other, rest: labels.rest })
    : { layers: [], others: [] };
  // The place of a part is its name in the rows: an id may be anything.
  const keys = layers.map((_, at) => `p${at}`);
  const hidden = keys.filter((_, at) => hiddenIds.includes(layers[at]?.id ?? ""));
  const setHidden = (next: readonly string[]) =>
    setHiddenIds(layers.filter((_, at) => next.includes(`p${at}`)).map(({ id }) => id));
  const series = layers.map(({ name, color }, at) => ({ key: `p${at}`, label: name, color }));
  const lines = [
    { key: "now", label: current, color: "var(--primary)" },
    ...(trend.before ? [{ key: "before", label: previous, color: "var(--muted-foreground)" }] : []),
  ];

  const rows: Row[] = stretches.map(({ from, to }, at) => {
    const name = names[at] ?? "";
    if (!split) {
      return {
        name,
        now: sum(trend.values, from, to),
        ...(trend.before && { before: sum(trend.before, from, to) }),
      };
    }
    return {
      name,
      ...Object.fromEntries(layers.map(({ values }, i) => [`p${i}`, sum(values, from, to)])),
    };
  });
  const shareRows: Row[] = split
    ? rows.map((row) => {
        const whole = keys.reduce((all, key) => all + ((row[key] as number | null) ?? 0), 0);
        return {
          name: row.name,
          ...Object.fromEntries(
            keys.map((key) => [key, whole > 0 ? ((row[key] as number | null) ?? 0) / whole : null]),
          ),
        };
      })
    : [];

  const name = typeof title === "string" ? title : current;
  const chart = {
    data: rows,
    index: "name",
    indexLabel: labels.stepNames[step],
    label: name,
    format,
    locale,
    noValueLabel: labels.noValue,
    emptyLabel: labels.empty,
    legend: split ? false : lines.length > 1,
    text: { ...labels.figure, total: labels.total, legend: labels.parts },
    className: "h-56 @2xl/panel:h-72",
  } as const;
  const stack = {
    ...chart,
    series,
    layout: asShares ? "percent" : "stacked",
    hiddenSeries: hidden,
    onHiddenSeriesChange: setHidden,
    maxSeries: 8,
  } as const;

  const write = (value: number) => number.format(value);
  const signed = new Intl.NumberFormat(locale, {
    style: "percent",
    maximumFractionDigits: 1,
    signDisplay: "exceptZero",
  });
  const points = new Intl.NumberFormat(locale, {
    maximumFractionDigits: 1,
    signDisplay: "exceptZero",
  });
  const whole = layers.reduce((all, one) => all + one.sum, 0);
  const wasWhole = layers.reduce((all, one) => all + (one.before ?? 0), 0);
  /** How a part has changed: as a share of what it was, or, among shares, in points. */
  const movedOf = ({ sum: value, before: was }: Layer) => {
    if (!asShares) {
      const change = changeOf(value, was);
      return change === null ? "" : signed.format(change);
    }
    if (was == null || wasWhole <= 0 || whole <= 0) return "";
    return labels.points(points.format((value / whole - was / wasWhole) * 100));
  };
  const amountOf = ({ sum: value }: Layer) =>
    asShares ? percent.format(whole > 0 ? value / whole : 0) : write(value);
  const hasChange = layers.some((one) => movedOf(one) !== "");
  const withOthers = others.length > 0;

  const note =
    known === "loading"
      ? "…"
      : known === "ready" || known === "refreshing"
        ? [noteOf(), hasCut && labels.cutNote[step]].filter(Boolean).join(" ")
        : "";

  function choose(next: string) {
    setSplit(next);
    setHiddenIds([]);
  }

  return (
    <div
      {...props}
      className={cn(
        // Alone on a page it has room around it. In a Dashboard that has it already.
        "@container/panel w-full min-w-0 p-4 text-foreground in-data-[slot=dashboard]:p-0 @2xl/panel:p-6",
        className,
      )}
    >
      <ChartPanel
        status={known}
        onRetry={onRetry}
        labels={{
          ...labels.panel,
          announcement: (title, said) => `${title}: ${said}`,
        }}
        table={
          <ChartTable
            data={split && asShares ? shareRows : rows}
            index="name"
            indexLabel={labels.stepNames[step]}
            series={split ? series : lines}
            label={name}
            format={split && asShares ? { style: "percent", maximumFractionDigits: 1 } : format}
            locale={locale}
            noValueLabel={labels.noValue}
            total={split && asShares ? "none" : "sum"}
            text={{ sum: labels.total }}
            size="sm"
          />
        }
      >
        <ChartPanelHeader>
          <ChartPanelTitle headingLevel={headingLevel}>{title}</ChartPanelTitle>
          {period && <ChartPanelDescription>{period}</ChartPanelDescription>}
          <ChartPanelStat>
            <StatValue
              value={total}
              format={format}
              locale={locale}
              noValueLabel={labels.noValue}
            />
            {/* While it loads nobody sees it, but it takes its room: on a phone that is a line or two. */}
            {(trend.before || known === "loading") && (
              <StatChange
                value={known === "loading" ? 0.1 : changeOf(comparable, earlier)}
                good={good}
                from={comparison}
                locale={locale}
                upLabel={labels.up}
                downLabel={labels.down}
                noChangeLabel={labels.noChange}
                noEarlierLabel={labels.noEarlier}
              />
            )}
          </ChartPanelStat>
        </ChartPanelHeader>

        {(splits.length > 0 || steps.length > 1 || status === "loading") && (
          // It has its room before anybody knows what is in it.
          <div className="flex min-h-8 min-w-0 flex-wrap items-center gap-2 print:hidden">
            {splits.length > 0 && (
              <Choice
                label={labels.splitBy}
                value={split?.id ?? none}
                onChange={choose}
                options={[
                  { value: none, label: labels.unsplit },
                  ...splits.map(({ id, name: label }) => ({ value: id, label })),
                ]}
              />
            )}
            {steps.length > 1 && (
              <Choice
                label={labels.step}
                value={step}
                onChange={(next) => setStep(next as Step)}
                options={steps.map((value) => ({ value, label: labels.steps[value] }))}
              />
            )}
            {split && (
              <SegmentedControl
                aria-label={labels.show}
                size="sm"
                value={asShares ? "shares" : "amounts"}
                onValueChange={(next) => setAsShares(next === "shares")}
              >
                <SegmentedControlItem value="amounts">{labels.amounts}</SegmentedControlItem>
                <SegmentedControlItem value="shares">{labels.shares}</SegmentedControlItem>
              </SegmentedControl>
            )}
          </div>
        )}

        <ChartPanelContent
          skeleton={split && rows.length <= BARS ? "bar" : "line"}
          emptyLabel={labels.empty}
          errorLabel={labels.failed}
          className="min-h-[var(--glowyx-chart-panel-height,16rem)] @2xl/panel:min-h-[var(--glowyx-chart-panel-height,20rem)]"
        >
          {!split ? (
            <LineChart {...chart} series={lines} curve="linear" />
          ) : (
            <div className="grid min-w-0 grid-cols-1 items-start gap-x-6 gap-y-3 @2xl/panel:grid-cols-[minmax(0,1fr)_minmax(0,17rem)]">
              {rows.length <= BARS ? (
                <StackedBarChart {...stack} fill="solid" total={!asShares} />
              ) : (
                <AreaChart {...stack} fill="solid" total={!asShares} />
              )}
              <div className="min-w-0">
                <ChartLegend
                  mode="toggle"
                  size="md"
                  swatch="cell"
                  series={series}
                  hidden={hidden}
                  onHiddenChange={setHidden}
                  values={Object.fromEntries(layers.map((one, at) => [`p${at}`, amountOf(one)]))}
                  {...(hasChange && {
                    shares: Object.fromEntries(layers.map((one, at) => [`p${at}`, movedOf(one)])),
                  })}
                  label={labels.parts}
                  valueLabel={asShares ? labels.share : labels.amount}
                  shareLabel={labels.change}
                  className="[&_table]:w-full [&_td]:whitespace-nowrap"
                />
                {withOthers && (
                  <Collapsible className="mt-1">
                    <CollapsibleTrigger className="group -mx-1 flex min-h-8 min-w-0 cursor-(--glowyx-cursor-action,pointer) items-center gap-1 rounded-sm px-1 text-start text-muted-foreground text-sm hover:text-foreground focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring">
                      <span className="min-w-0">{labels.inOther(others.length)}</span>
                      <ChevronDownIcon
                        aria-hidden="true"
                        className="size-4 shrink-0 transition-transform group-data-panel-open:rotate-180 motion-reduce:transition-none"
                      />
                    </CollapsibleTrigger>
                    <CollapsibleContent>
                      <ul
                        // Safari takes a list without bullets for none.
                        // biome-ignore lint/a11y/noRedundantRoles: see above
                        role="list"
                        className="list-none py-1 text-muted-foreground text-sm"
                      >
                        {others.map((one) => (
                          <li key={one.id} className="flex min-w-0 gap-x-3 py-0.5">
                            <span className="min-w-0 flex-1">{one.name}</span>
                            <bdi className="tabular-nums">{amountOf(one)}</bdi>
                            {hasChange && (
                              <bdi className="min-w-12 text-end tabular-nums">{movedOf(one)}</bdi>
                            )}
                          </li>
                        ))}
                      </ul>
                    </CollapsibleContent>
                  </Collapsible>
                )}
              </div>
            </div>
          )}
        </ChartPanelContent>

        {(note || link) && (
          <ChartPanelFooter>
            {note && (
              <p
                className={cn(
                  "min-w-0 grow basis-60 text-pretty",
                  // Its room, so that what stands below the panel stays where it is.
                  known === "loading" && "min-h-10 @md/panel:min-h-5",
                )}
                // The server and the browser may write its numbers differently.
                suppressHydrationWarning
              >
                {known === "loading" ? <span className="invisible">{note}</span> : note}
              </p>
            )}
            {link && (
              <Link href={link.href} className="ms-auto text-sm @max-md/panel:ms-0">
                {link.label}
              </Link>
            )}
          </ChartPanelFooter>
        )}
      </ChartPanel>
    </div>
  );

  /** The largest change there is, if it is worth a sentence. */
  function noteOf(): string | null {
    const say = (
      of: typeof labels.partMoved,
      place: string,
      value: number | null,
      was: number | null | undefined,
    ) => {
      const change = changeOf(value, was);
      if (change === null || value === null || was == null) return null;
      if (Math.abs(change) < WORTH_SAYING) return null;
      const share = percent.format(Math.abs(change));
      return of(place, write(Math.abs(value - was)), share, value > was);
    };
    if (split) {
      const all = split.parts
        .map((part) => ({ part, value: sum(part.values) }))
        .filter(({ part, value }) => value !== null && part.before != null)
        .map(({ part, value }) => ({
          part,
          value: value as number,
          by: Math.abs((value as number) - (part.before as number)),
        }))
        .sort((a, b) => b.by - a.by);
      const [most] = all;
      return most ? say(labels.partMoved, most.part.name, most.value, most.part.before) : null;
    }
    if (!trend.before) return null;
    const all = stretches
      .map(({ from, to }, at) => {
        const [value, was] = alike(trend.values.slice(from, to), trend.before?.slice(from, to));
        return { place: labels.stepIn[step](names[at] ?? ""), value, was };
      })
      .filter(({ value, was }) => changeOf(value, was) !== null)
      .sort(
        (a, b) =>
          Math.abs(changeOf(b.value, b.was) as number) -
          Math.abs(changeOf(a.value, a.was) as number),
      );
    const [most] = all;
    return most ? say(labels.stepMoved, most.place, most.value, most.was) : null;
  }
}

interface ChoiceProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: readonly { value: string; label: string }[];
}

/** A small select that says what it is for in its own words, so that it needs no label beside it. */
function Choice({ label, value, onChange, options }: ChoiceProps) {
  return (
    <Select items={options} value={value} onValueChange={(next) => onChange(next ?? "")}>
      <SelectTrigger size="sm" aria-label={label} className="w-auto max-w-full">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {options.map((option) => (
          <SelectItem key={option.value} value={option.value}>
            {option.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
