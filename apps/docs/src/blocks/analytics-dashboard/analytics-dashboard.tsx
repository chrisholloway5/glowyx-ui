"use client";

import { cn } from "cn";
import {
  Avatar,
  AvatarFallback,
  Badge,
  type BadgeProps,
  BarChart,
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  DonutChart,
  LineChart,
  Progress,
  ProgressLabel,
  ProgressValue,
  ScrollArea,
  Sparkline,
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  Toggle,
  ToggleGroup,
} from "glowyx-ui";
import { ArrowDownIcon, ArrowUpIcon } from "lucide-react";
import { type ComponentPropsWithoutRef, useState } from "react";
import {
  currency,
  locale,
  type OrderRow,
  type PeriodData,
  type PeriodKey,
  periods,
  type RevenueRow,
  recentOrders,
} from "./analytics-dashboard-data";

export type AnalyticsDashboardProps = Omit<ComponentPropsWithoutRef<"div">, "children">;

const wholeMoney: Intl.NumberFormatOptions = {
  style: "currency",
  currency,
  maximumFractionDigits: 0,
};
const oneDecimal: Intl.NumberFormatOptions = {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
};

const count = new Intl.NumberFormat(locale);
const money = new Intl.NumberFormat(locale, wholeMoney);
const moneyAndCents = new Intl.NumberFormat(locale, { style: "currency", currency });
const percent = new Intl.NumberFormat(locale, { ...oneDecimal, style: "percent" });
const percentChange = new Intl.NumberFormat(locale, {
  ...oneDecimal,
  style: "percent",
  signDisplay: "exceptZero",
});
const pointsChange = new Intl.NumberFormat(locale, { ...oneDecimal, signDisplay: "exceptZero" });

/** 0 of 0, as in a period with no sales, is 0. */
const ratio = (part: number, whole: number) => (part === 0 ? 0 : part / whole);

/** The row with the largest number, or undefined when there are no rows. */
function largest<T>(rows: readonly T[], read: (row: T) => number): T | undefined {
  return rows.reduce<T | undefined>(
    (top, row) => (top && read(top) >= read(row) ? top : row),
    undefined,
  );
}

type Sales = Pick<RevenueRow, "revenue" | "orders" | "refunds">;

/** What a list of rows adds up to, beside the same for the period before. */
function totals(rows: readonly RevenueRow[]): { now: Sales; before: Sales } {
  const sum = (key: Exclude<keyof RevenueRow, "label">) =>
    rows.reduce((total, row) => total + row[key], 0);
  return {
    now: { revenue: sum("revenue"), orders: sum("orders"), refunds: sum("refunds") },
    before: {
      revenue: sum("previousRevenue"),
      orders: sum("previousOrders"),
      refunds: sum("previousRefunds"),
    },
  };
}

interface Metric {
  label: string;
  read: (sales: Sales) => number;
  format: Intl.NumberFormat;
  /** A rate changes by percentage points: a percentage of a percentage exaggerates. */
  inPoints?: boolean;
  lowerIsBetter?: boolean;
}

const revenueMetric: Metric = {
  label: "Revenue",
  read: (sales) => sales.revenue,
  format: money,
};

const metrics: readonly Metric[] = [
  revenueMetric,
  { label: "Orders", read: (sales) => sales.orders, format: count },
  {
    label: "Average order",
    read: (sales) => ratio(sales.revenue, sales.orders),
    format: moneyAndCents,
  },
  {
    label: "Refund rate",
    read: (sales) => ratio(sales.refunds, sales.orders),
    format: percent,
    inPoints: true,
    lowerIsBetter: true,
  },
];

/**
 * How far a metric moved from the period before. Under half a percent, or 0.05 points, is 0.
 * Undefined when there are sales now and there were none before: nothing to compare with.
 */
function changeOf({ read, inPoints }: Metric, rows: readonly RevenueRow[]): number | undefined {
  const { now, before } = totals(rows);
  if (inPoints ? now.orders && !before.orders : read(now) && !read(before)) return undefined;
  const difference = read(now) - read(before);
  const change = inPoints ? difference * 100 : ratio(difference, read(before));
  return Math.abs(change) < (inPoints ? 0.05 : 0.005) ? 0 : change;
}

/** A metric over its period. Each point covers a sixth of it, so that one odd day is no trend. */
function trendOf({ read }: Metric, rows: readonly RevenueRow[]): number[] {
  const span = Math.ceil(rows.length / 6);
  return rows.slice(span - 1).map((_, i) => read(totals(rows.slice(i, i + span)).now));
}

function ChangeBadge({ change, metric }: { change: number; metric: Metric }) {
  if (change === 0) return <Badge variant="secondary">No change</Badge>;
  const better = metric.lowerIsBetter ? change < 0 : change > 0;
  const Arrow = change > 0 ? ArrowUpIcon : ArrowDownIcon;
  return (
    <Badge variant={better ? "success" : "error"} suppressHydrationWarning>
      <Arrow aria-hidden="true" />
      {metric.inPoints ? `${pointsChange.format(change)} pts` : percentChange.format(change)}
    </Badge>
  );
}

function MetricCard({ metric, period }: { metric: Metric; period: PeriodData }) {
  const change = changeOf(metric, period.revenue);

  return (
    // Closer together than a card's parts, so that a number reads with its name and its change.
    <Card className="gap-2">
      <CardContent render={<dt />} className="text-muted-foreground text-sm">
        {metric.label}
      </CardContent>
      <CardContent render={<dd />} className="flex flex-wrap items-center justify-between gap-4">
        {/* At least as wide in every card, so the sparklines move below their numbers together. */}
        <span
          className="min-w-[min(7rem,100%)] font-semibold text-2xl tabular-nums"
          suppressHydrationWarning
        >
          {metric.format.format(metric.read(totals(period.revenue).now))}
        </span>
        <Sparkline area className="grow" data={trendOf(metric, period.revenue)} />
      </CardContent>
      {/* Positioned, so its hidden text can't stretch the page around a scrolling layout. */}
      <CardContent render={<dd />} className="relative mt-1 flex">
        {change === undefined ? (
          <Badge variant="secondary">No earlier sales</Badge>
        ) : (
          <>
            <ChangeBadge change={change} metric={metric} />
            <span className="sr-only">{` vs the previous ${period.name}`}</span>
          </>
        )}
      </CardContent>
    </Card>
  );
}

interface PeriodCardProps {
  period: PeriodData;
  /** Whether the period's rows are months, not days. */
  monthly?: boolean;
}

function RevenueCard({ period, monthly }: PeriodCardProps) {
  const [view, setView] = useState("chart");
  const total = money.format(totals(period.revenue).now.revenue);
  const change = changeOf(revenueMetric, period.revenue);
  let trend = `no change on the ${period.name} before`;
  if (change === undefined) trend = `with no sales in the ${period.name} before`;
  else if (change !== 0) {
    const amount = percent.format(Math.abs(change));
    trend = `${change > 0 ? "up" : "down"} ${amount} on the ${period.name} before`;
  }
  const best = largest(period.revenue, (row) => row.revenue);

  return (
    <Card className="@2xl:col-span-2">
      <CardHeader>
        <CardTitle render={<h2>Revenue</h2>} />
        {best ? (
          <CardDescription suppressHydrationWarning>
            {`Best ${monthly ? "month" : "day"}: ${best.label}, ${money.format(best.revenue)}`}
          </CardDescription>
        ) : null}
        {/* Under the title when large text leaves no room beside it. */}
        <CardAction className="@max-3xs:col-start-1 @max-3xs:row-span-1 @max-3xs:row-start-auto">
          <ToggleGroup
            aria-label="Revenue view"
            variant="outline"
            size="sm"
            className="noscript:hidden"
            value={[view]}
            onValueChange={([next]) => next && setView(next)}
          >
            <Toggle value="chart">Chart</Toggle>
            <Toggle value="table">Table</Toggle>
          </ToggleGroup>
        </CardAction>
      </CardHeader>
      <CardContent className="flex grow flex-col">
        {view === "chart" ? (
          <LineChart
            className="h-56 grow @4xl:h-72"
            label="Revenue"
            description={`Revenue was ${total} in the last ${period.name}, ${trend}`}
            data={period.revenue}
            index="label"
            indexLabel={monthly ? "Month" : "Date"}
            series={[
              { key: "revenue", label: "This period", area: true },
              {
                key: "previousRevenue",
                label: "Previous period",
                color: "var(--muted-foreground)",
              },
            ]}
            format={wholeMoney}
            locale={locale}
          />
        ) : (
          <ScrollArea aria-label="Revenue" className="h-56 grow @4xl:h-72">
            <Table>
              <TableCaption className="sr-only">Revenue</TableCaption>
              <TableHeader>
                <TableRow>
                  <TableHead>{monthly ? "Month" : "Date"}</TableHead>
                  {/* Free to wrap, so all three columns fit a phone. */}
                  <TableHead className="whitespace-normal py-2.5 text-end">This period</TableHead>
                  <TableHead className="whitespace-normal py-2.5 text-end">
                    Previous period
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {period.revenue.map((row) => (
                  <TableRow key={row.label}>
                    {/* Low enough for a week to fit, and for the box to cut a row that goes on. */}
                    <TableHead scope="row" className="h-8">
                      {row.label}
                    </TableHead>
                    <TableCell className="py-1.5 text-end tabular-nums">
                      {money.format(row.revenue)}
                    </TableCell>
                    <TableCell className="py-1.5 text-end tabular-nums">
                      {money.format(row.previousRevenue)}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </ScrollArea>
        )}
      </CardContent>
    </Card>
  );
}

function ChannelsCard({ period }: PeriodCardProps) {
  const top = largest(period.channels, (row) => row.sales);
  const total = money.format(totals(period.revenue).now.revenue);

  return (
    <Card>
      <CardHeader>
        <CardTitle render={<h2>Sales by channel</h2>} />
      </CardHeader>
      <CardContent className="flex grow flex-col justify-center">
        <DonutChart
          className="mx-auto w-full max-w-100"
          label="Sales by channel"
          description={
            top &&
            `${top.channel} brought in the most, ${money.format(top.sales)} of ${total} in the last ${period.name}`
          }
          data={period.channels}
          index="channel"
          indexLabel="Channel"
          series={{ key: "sales", label: "Sales" }}
          format={wholeMoney}
          locale={locale}
        />
      </CardContent>
    </Card>
  );
}

function CustomersCard({ period, monthly }: PeriodCardProps) {
  const sum = (key: "new" | "returning") =>
    count.format(period.customers.reduce((total, row) => total + row[key], 0));

  return (
    <Card>
      <CardHeader>
        <CardTitle render={<h2>New and returning customers</h2>} />
      </CardHeader>
      <CardContent className="flex grow flex-col">
        <BarChart
          className="h-56 grow @4xl:h-72"
          label="New and returning customers"
          description={`${sum("new")} new and ${sum("returning")} returning customers in the last ${period.name}`}
          data={period.customers}
          index="label"
          indexLabel={monthly ? "Month" : "Date"}
          series={[
            { key: "new", label: "New" },
            { key: "returning", label: "Returning" },
          ]}
          locale={locale}
        />
      </CardContent>
    </Card>
  );
}

function ProductsCard({ period }: PeriodCardProps) {
  const top = largest(period.products, (row) => row.revenue);

  return (
    <Card>
      <CardHeader>
        <CardTitle render={<h2>Top products</h2>} />
      </CardHeader>
      <CardContent>
        <BarChart
          orientation="horizontal"
          label="Top products"
          description={
            top &&
            `Best seller: ${top.name}, ${money.format(top.revenue)} in the last ${period.name}`
          }
          data={period.products}
          index="name"
          indexLabel="Product"
          series={[{ key: "revenue", label: "Revenue" }]}
          format={wholeMoney}
          locale={locale}
        />
      </CardContent>
    </Card>
  );
}

function TargetCard({ period }: PeriodCardProps) {
  const { revenue } = totals(period.revenue).now;
  const missing = period.target - revenue;

  return (
    <Card>
      <CardHeader>
        <CardTitle render={<h2>Target</h2>} />
      </CardHeader>
      <CardContent className="flex flex-col gap-2">
        <p className="pb-2 text-muted-foreground text-sm">
          <span
            className="font-semibold text-2xl text-foreground tabular-nums"
            suppressHydrationWarning
          >
            {missing > 0 ? money.format(missing) : "Target reached"}
          </span>
          {missing > 0 ? " to go" : null}
        </p>
        <Progress value={revenue} max={period.target} locale={locale}>
          <ProgressLabel>{period.targetLabel}</ProgressLabel>
          <ProgressValue />
        </Progress>
        <p className="text-muted-foreground text-sm tabular-nums" suppressHydrationWarning>
          {`${money.format(revenue)} of ${money.format(period.target)}`}
        </p>
      </CardContent>
    </Card>
  );
}

const statusVariant: Record<OrderRow["status"], BadgeProps["variant"]> = {
  Paid: "success",
  Pending: "warning",
  Refunded: "secondary",
  Failed: "error",
};

function OrdersCard() {
  return (
    <Card className="col-span-full">
      <CardHeader>
        <CardTitle render={<h2>Recent orders</h2>} />
      </CardHeader>
      <CardContent>
        {/* Closer together on a phone, so that the amounts fit beside the rest in a wide font too. */}
        <Table className="@max-lg:[&_:is(td,th):first-child]:ps-0 @max-lg:[&_:is(td,th):last-child]:pe-0 @max-lg:[&_:is(td,th)]:px-1">
          <TableCaption className="sr-only">Recent orders</TableCaption>
          <TableHeader>
            <TableRow>
              <TableHead>Order</TableHead>
              <TableHead>Customer</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-end">Amount</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {recentOrders.map((order) => (
              <TableRow key={order.id}>
                <TableHead scope="row" className="font-normal text-foreground">
                  {order.id}
                </TableHead>
                <TableCell>
                  <div className="flex items-center gap-3">
                    <Avatar size="sm" aria-hidden="true" className="@max-lg:hidden">
                      <AvatarFallback>{order.initials}</AvatarFallback>
                    </Avatar>
                    {order.customer}
                  </div>
                </TableCell>
                <TableCell>
                  <Badge variant={statusVariant[order.status]}>{order.status}</Badge>
                </TableCell>
                <TableCell className="text-end tabular-nums" suppressHydrationWarning>
                  {moneyAndCents.format(order.amount)}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}

/**
 * A shop's sales at a glance. It lays itself out by its own width, so it fits a whole page or the
 * space beside a sidebar.
 */
export function AnalyticsDashboard({ className, ...props }: AnalyticsDashboardProps) {
  const [periodKey, setPeriodKey] = useState<PeriodKey>("30d");
  const period = periods[periodKey];
  const monthly = periodKey === "12m";

  return (
    <div className={cn("@container", className)} {...props}>
      <div className="grid grid-cols-1 gap-4 p-4 *:break-inside-avoid @2xl:grid-cols-2 @2xl:gap-6 @2xl:p-6 @4xl:grid-cols-3">
        <div className="col-span-full flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-col gap-3">
            {/* Shrinks with the dashboard, so that large text can't push it off a phone. */}
            <h1 className="font-extrabold font-stretch-expanded text-[min(2.25rem,12cqi)] leading-[1.1] tracking-tight">
              Overview
            </h1>
            <p aria-live="polite" className="text-lg text-muted-foreground">
              {`Sales for the last ${period.name}, against the ${period.name} before`}
            </p>
          </div>
          {/* Pressing the selected toggle again sends an empty value, which changes nothing. */}
          <ToggleGroup
            aria-label="Period"
            variant="outline"
            className="noscript:hidden"
            value={[periodKey]}
            onValueChange={([next]) => next && setPeriodKey(next)}
          >
            <Toggle value="7d">7 days</Toggle>
            <Toggle value="30d">30 days</Toggle>
            <Toggle value="12m">12 months</Toggle>
          </ToggleGroup>
        </div>

        <dl className="col-span-full grid grid-cols-1 gap-4 @2xl:grid-cols-2 @2xl:gap-6 @4xl:grid-cols-4">
          {metrics.map((metric) => (
            <MetricCard key={metric.label} metric={metric} period={period} />
          ))}
        </dl>

        <RevenueCard period={period} monthly={monthly} />
        <ChannelsCard period={period} />
        <CustomersCard period={period} monthly={monthly} />
        <ProductsCard period={period} />
        <TargetCard period={period} />
        <OrdersCard />
      </div>
    </div>
  );
}
