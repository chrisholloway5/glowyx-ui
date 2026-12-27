import { BarChart, BarList } from "glowyx-ui";
import { site } from "@/content/site";
import type { ReportRow } from "@/lib/server";
import { type Measure, measures } from "./report-measures";

/** Columns along the time, or the largest first. Its code comes after the table. */
export function ReportChart({
  rows,
  byTime,
  measure,
  title,
}: {
  rows: readonly ReportRow[];
  byTime: boolean;
  measure: Measure;
  title: string;
}) {
  const format =
    measure === "sales"
      ? { style: "currency" as const, currency: site.currency, maximumFractionDigits: 0 }
      : {};
  const figureOf = (row: ReportRow) => (measure === "sales" ? row.sales / 100 : row[measure]);
  if (byTime) {
    return (
      <BarChart
        // The table has the newest on top, and a chart goes on to the right.
        data={[...rows].reverse().map((row) => ({ name: row.label, value: figureOf(row) }))}
        index="name"
        series={[
          {
            key: "value",
            label: measures.find(({ value }) => value === measure)?.label ?? "",
            color: "var(--primary)",
          },
        ]}
        label={title}
        format={format}
        locale={site.locale}
        className="h-64"
      />
    );
  }
  return (
    <BarList
      data={rows.map((row) => ({ name: row.label, value: figureOf(row) }))}
      label={title}
      max={8}
      size="sm"
      color="var(--primary)"
      format={format}
      locale={site.locale}
    />
  );
}
