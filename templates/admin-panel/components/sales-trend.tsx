import { formatDate, LineChart } from "glowyx-ui";
import { site } from "@/content/site";
import type { Overview } from "@/lib/server";

/** Sales of a time over those it is compared with. Its code comes after the figures. */
export function SalesTrend({ overview: { trend, stretches } }: { overview: Overview }) {
  const byWeek = trend.length > 1 && trend.length < 20 && trend.length !== 7;
  return (
    <LineChart
      data={trend.map(({ day, sales, earlier }) => ({
        day: formatDate(day, { locale: site.locale, parts: { day: "numeric", month: "short" } }),
        sales: sales / 100,
        earlier: earlier / 100,
      }))}
      index="day"
      indexLabel={byWeek ? "Week from" : "Day"}
      label={byWeek ? "Sales by week" : "Sales by day"}
      series={[
        { key: "sales", label: "Sales", color: "var(--primary)" },
        {
          key: "earlier",
          label: stretches > 1 ? "Usual" : "Before",
          color: "var(--muted-foreground)",
        },
      ]}
      curve="linear"
      format={{ style: "currency", currency: site.currency, maximumFractionDigits: 0 }}
      locale={site.locale}
      className="h-60"
    />
  );
}
