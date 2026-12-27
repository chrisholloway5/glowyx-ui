import {
  BarChart,
  ChartPanel,
  ChartPanelContent,
  ChartPanelDescription,
  ChartPanelHeader,
  ChartPanelTitle,
  ChartTable,
  formatDate,
  Meter,
  MeterLabel,
  MeterValue,
  Status,
} from "glowyx-ui";
import { useMemo } from "react";
import type { Machine, Month, labels as ourLabels } from "./record-page-data";
import type { Writing } from "./record-page-facts";
import type { Loaded } from "./record-page-load";
import { Panel } from "./record-page-panel";

export interface PartProps extends Writing {
  labels: typeof ourLabels;
  /** The level of the titles in it. */
  headingLevel: 2 | 3;
}

/** The first page: what is broken, when the next service is due and how much it has run. */
export function Overview({
  record: { faults, service },
  hours,
  labels,
  headingLevel,
  locale,
}: PartProps & { record: Machine; hours: Loaded<readonly Month[]> }) {
  const write = (value: number) => new Intl.NumberFormat(locale).format(value);
  const day = (value: string) => formatDate(value, { locale });
  const left = service.next - service.hours;
  const months = useMemo(() => {
    const name = new Intl.DateTimeFormat(locale, {
      month: "short",
      year: "numeric",
      timeZone: "UTC",
    });
    return (hours.value ?? []).map(({ month, hours: run }) => ({
      month: name.format(new Date(`${month}-01T00:00:00Z`)),
      hours: run,
    }));
  }, [hours.value, locale]);
  const chart = {
    data: months,
    index: "month",
    series: [{ key: "hours", label: labels.hoursUnit }],
    label: labels.hours,
    indexLabel: labels.month,
    locale,
  } as const;
  const known = hours.isLoading ? "loading" : hours.isFailed ? "error" : "ready";

  return (
    <div className="flex min-w-0 flex-col gap-4">
      <div className="grid min-w-0 grid-cols-1 gap-4 @3xl/record:grid-cols-2">
        <Panel title={labels.openFaults} headingLevel={headingLevel}>
          {faults.length === 0 ? (
            <p className="text-muted-foreground text-sm">{labels.noFaults}</p>
          ) : (
            <ul className="flex flex-col gap-3 text-sm">
              {faults.map(({ id, day: since, what, solved }) => (
                <li key={id} className="wrap-anywhere">
                  <span className="font-medium">{what}</span>
                  <span className="flex flex-wrap items-center gap-x-3 text-muted-foreground">
                    {!solved && <Status tone="error">{labels.isOpen}</Status>}
                    <span suppressHydrationWarning>
                      {solved
                        ? labels.faultSolved(day(since), day(solved))
                        : labels.faultSince(day(since))}
                    </span>
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Panel>
        <Panel title={labels.next} headingLevel={headingLevel}>
          <Meter
            value={service.hours - service.last}
            max={service.next - service.last}
            tone={left <= 0 ? "error" : "auto"}
            suppressHydrationWarning
            getAriaValueText={() =>
              left > 0 ? labels.nextIn(write(left)) : labels.isDue(write(-left))
            }
          >
            <MeterLabel suppressHydrationWarning>{labels.nextOn(day(service.day))}</MeterLabel>
            <MeterValue suppressHydrationWarning>
              {() => (left > 0 ? labels.nextIn(write(left)) : labels.isDue(write(-left)))}
            </MeterValue>
          </Meter>
        </Panel>
      </div>
      <ChartPanel
        status={
          hours.value === undefined
            ? known
            : hours.isLoading
              ? "refreshing"
              : months.length === 0
                ? "empty"
                : "ready"
        }
        onRetry={hours.reload}
        labels={{
          ...labels.chart,
          announcement: (title, said) => `${title}: ${said}`,
        }}
        table={<ChartTable {...chart} total="sum" text={{ sum: labels.sum }} size="sm" />}
      >
        <ChartPanelHeader>
          <ChartPanelTitle headingLevel={headingLevel}>{labels.hours}</ChartPanelTitle>
          <ChartPanelDescription>{labels.hoursText}</ChartPanelDescription>
        </ChartPanelHeader>
        <ChartPanelContent skeleton="bar" emptyLabel={labels.noHours} errorLabel={labels.failed}>
          <BarChart {...chart} />
        </ChartPanelContent>
      </ChartPanel>
    </div>
  );
}
