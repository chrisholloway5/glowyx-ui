import {
  BarChart,
  ChartPanel,
  ChartPanelContent,
  ChartPanelDescription,
  ChartPanelHeader,
  ChartPanelTitle,
  ChartTable,
} from "glowyx-ui";
import { useMemo } from "react";
import type { Month } from "./record-page-data";
import type { Loaded } from "./record-page-load";
import type { PartProps } from "./record-page-overview";

/** How much it has run, month by month. It comes with its numbers and not with the page: a chart is a lot of script. */
export function Hours({
  hours,
  labels,
  headingLevel,
  locale,
}: PartProps & { hours: Loaded<readonly Month[]> }) {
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

  return (
    <ChartPanel
      status={hours.isLoading ? "refreshing" : months.length === 0 ? "empty" : "ready"}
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
      <ChartPanelContent skeleton="bar" emptyLabel={labels.noHours}>
        <BarChart {...chart} />
      </ChartPanelContent>
    </ChartPanel>
  );
}
