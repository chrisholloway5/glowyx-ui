"use client";

import {
  addDays,
  addMonths,
  Button,
  EmptyState,
  EmptyStateDescription,
  EmptyStateTitle,
  formatDate,
  formatDateRange,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Skeleton,
  Table,
  TableBody,
  TableCell,
  TableFooter,
  TableHead,
  TableHeader,
  TableRow,
  Toggle,
  ToggleGroup,
  usePrint,
} from "glowyx-ui";
import { Printer } from "lucide-react";
import dynamic from "next/dynamic";
import { type ReactNode, Suspense, useRef } from "react";
import { customerHref, pages, site } from "@/content/site";
import { type Grouping, getReport, type Report, type ReportRow } from "@/lib/server";
import { useAnswer } from "@/lib/use-answer";
import { useMe } from "@/lib/use-me";
import { useSearchText } from "@/lib/use-search-text";
import { Failure, NotOpen } from "./failure";
import { Money, moneyText, numberText } from "./money";
import { dayText } from "./order-parts";
import { gutter, PageTop } from "./page-top";
import { type Measure, measures } from "./report-measures";

const ReportChart = dynamic(() => import("./report-chart").then((file) => file.ReportChart), {
  loading: () => <div className="h-64" />,
});

const groupings: { value: Grouping; label: string; column: string }[] = [
  { value: "month", label: "by month", column: "Month" },
  { value: "week", label: "by week", column: "Week from" },
  { value: "kind", label: "by kind of customer", column: "Kind" },
  { value: "customer", label: "by customer", column: "Customer" },
  { value: "group", label: "by group of parts", column: "Group" },
];

const times = [
  { value: "28", label: "the last 4 weeks" },
  { value: "91", label: "the last 13 weeks" },
  { value: "182", label: "the last 26 weeks" },
  { value: "all", label: "everything" },
];

export function ReportPage() {
  return (
    <Suspense fallback={<ReportAt search={null} setSearch={() => {}} />}>
      <ReportHere />
    </Suspense>
  );
}

function ReportHere() {
  const [search, setSearch] = useSearchText();
  return <ReportAt search={search} setSearch={setSearch} />;
}

const rowName = (row: ReportRow, grouping: Grouping) =>
  !row.day
    ? row.label
    : formatDate(row.day, {
        locale: site.locale,
        parts:
          grouping === "month"
            ? { month: "long", year: "numeric" }
            : { day: "numeric", month: "short", year: "numeric" },
      });

function ReportAt({
  search,
  setSearch,
}: {
  search: string | null;
  setSearch: ReturnType<typeof useSearchText>[1];
}) {
  const me = useMe();
  const params = new URLSearchParams(search ?? "");
  const grouping = groupings.find(({ value }) => value === params.get("by")) ?? groupings[0];
  const time = times.find(({ value }) => value === params.get("days")) ?? times[1];
  const measure = measures.find(({ value }) => value === params.get("show")) ?? measures[0];
  const by = grouping?.value ?? "month";
  const show: Measure = measure?.value ?? "sales";
  const days = time?.value === "all" ? null : Number(time?.value ?? 91);
  const answer = useAnswer(
    search === null || !me.may("report") ? null : `report:${by}:${days}`,
    (signal) => getReport(by, days, signal),
    { keep: true },
  );
  const { data } = answer;
  const sheet = useRef<HTMLDivElement>(null);
  const title = `${measure?.label} ${grouping?.label}`;
  const { print, printing } = usePrint(sheet, { title, page: "A4", margin: "14mm" });

  const set = (name: string, value: string, usual: string) =>
    setSearch(
      (last) => {
        const next = new URLSearchParams(last);
        if (value === usual) next.delete(name);
        else next.set(name, value);
        return next.toString();
      },
      { push: true },
    );

  if (!me.may("report")) {
    return (
      <>
        <PageTop title={pages.report.title} />
        <NotOpen />
      </>
    );
  }

  return (
    <>
      <PageTop
        title={pages.report.title}
        about={
          data?.start
            ? formatDateRange({ start: data.start, end: data.end }, { locale: site.locale })
            : "\u00a0"
        }
      >
        <Button
          size="sm"
          variant="outline"
          disabled={!data || data.rows.length === 0 || printing}
          onClick={() => void print()}
        >
          <Printer /> Print
        </Button>
      </PageTop>
      <div
        className={`${gutter} flex flex-wrap items-center gap-2 border-border border-b py-2 text-sm print:hidden`}
      >
        <ToggleGroup
          aria-label="What is counted"
          size="sm"
          value={[show]}
          onValueChange={([value]) => value && set("show", value, "sales")}
        >
          {measures.map(({ value, label }) => (
            <Toggle key={value} value={value}>
              {label}
            </Toggle>
          ))}
        </ToggleGroup>
        <Choice
          label="Grouped"
          items={groupings}
          value={by}
          onChange={(value) => set("by", value, "month")}
          className="max-sm:min-w-36 max-sm:flex-1 sm:w-46"
        />
        <Choice
          label="Time"
          items={times}
          value={time?.value ?? "91"}
          onChange={(value) => set("days", value, "91")}
          className="max-sm:min-w-36 max-sm:flex-1 sm:w-42"
        />
      </div>
      {answer.status === "error" ? (
        <Failure of={answer} />
      ) : data?.rows.length === 0 ? (
        <EmptyState live>
          <EmptyStateTitle>No order in this time</EmptyStateTitle>
          <EmptyStateDescription>Choose a longer one, or come back tomorrow.</EmptyStateDescription>
        </EmptyState>
      ) : (
        <div ref={sheet} className="@container/records" aria-busy={!data || answer.refetching}>
          <div className={`${gutter} py-4`}>
            <h2 className="mb-1 font-medium text-sm">{title}</h2>
            {/* On paper the title of the page isn't there. */}
            {data?.start && (
              <p className="hidden text-sm print:block">
                {site.name},{" "}
                {formatDateRange({ start: data.start, end: data.end }, { locale: site.locale })}
              </p>
            )}
            <div className="mt-3 min-h-64">
              {data && (
                <ReportChart
                  rows={data.rows.map((row) => ({ ...row, label: rowName(row, by) }))}
                  byTime={by === "month" || by === "week"}
                  measure={show}
                  title={title}
                />
              )}
            </div>
          </div>
          <Rows data={data} by={by} column={grouping?.column ?? ""} show={show} />
          <p className={`${gutter} py-4 text-muted-foreground text-sm`}>
            {days !== null && "Whole days, without today. "}
            An order counts on the day it came in, with its delivery, unless it was cancelled.
            {by === "group" && " One with parts of several groups counts in each of them."}
          </p>
        </div>
      )}
    </>
  );
}

function Choice({
  label,
  items,
  value,
  onChange,
  className,
}: {
  label: string;
  items: { value: string; label: string }[];
  value: string;
  onChange: (value: string) => void;
  className: string;
}) {
  return (
    <Select items={items} value={value} onValueChange={(next) => next && onChange(next)}>
      <SelectTrigger size="sm" aria-label={label} className={className}>
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {items.map((item) => (
          <SelectItem key={item.value} value={item.value}>
            {item.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

function Rows({
  data,
  by,
  column,
  show,
}: {
  data: Report | undefined;
  by: Grouping;
  column: string;
  show: Measure;
}) {
  const me = useMe();
  const edges = "first:ps-4 last:pe-4 lg:first:ps-6 lg:last:pe-6";
  const figure = `${edges} font-mono text-[0.94em]`;
  // A narrow table has room for one count beside the sales: the pieces, if the picture shows them.
  const ofOrders = show === "pieces" ? "@max-lg/records:hidden print:table-cell" : "";
  const ofPieces = show === "pieces" ? "" : "@max-lg/records:hidden print:table-cell";
  /** The columns behind the sales are hidden there. */
  const atEdge = "@max-lg/records:pe-4";
  /** Each column has its share of the room, so that none moves when the figures come. */
  const head = `${edges} @max-lg/records:w-16 @lg/records:w-[15%]`;
  const total = data?.total;
  const whole = total?.[show] ?? 0;
  const share = (part: number) =>
    whole === 0
      ? ""
      : `${((part / whole) * 100).toLocaleString(site.locale, { maximumFractionDigits: 1, minimumFractionDigits: 1 })}%`;
  /** A month or a week that the time cuts through has fewer days than the others. */
  const cutOf = ({ day }: ReportRow) => {
    if (!day || !data?.start) return null;
    const last = by === "month" ? addDays(addMonths(day, 1), -1) : addDays(day, 6);
    if (day < data.start) return `from ${dayText(data.start, { weekday: false })}`;
    return last > data.end ? `until ${dayText(data.end, { weekday: false })}` : null;
  };
  const nameOf = (row: ReportRow): ReactNode =>
    by === "customer" && me.may("customers") ? (
      <a
        href={customerHref(row.id)}
        className="rounded-sm underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-ring print:no-underline"
      >
        {row.label}
      </a>
    ) : (
      <>
        {rowName(row, by)}
        {cutOf(row) && <span className="text-muted-foreground">, {cutOf(row)}</span>}
      </>
    );
  const cells = (row: Pick<ReportRow, "orders" | "pieces" | "sales">, isTotal = false) => (
    <>
      <TableCell numeric className={`${figure} ${ofOrders}`}>
        {numberText(row.orders)}
      </TableCell>
      <TableCell numeric className={`${figure} ${ofPieces}`}>
        {numberText(row.pieces)}
      </TableCell>
      <TableCell numeric className={`${figure} ${atEdge}`}>
        {moneyText(row.sales)}
      </TableCell>
      <TableCell
        numeric
        className={`${figure} text-muted-foreground @max-2xl/records:hidden print:table-cell`}
      >
        {by === "group"
          ? isTotal
            ? ""
            : null
          : row.orders > 0 && <Money cents={row.sales / row.orders} className="text-[1em]!" />}
      </TableCell>
      <TableCell
        numeric
        className={`${figure} text-muted-foreground @max-lg/records:hidden print:table-cell`}
      >
        {isTotal ? "" : share(row[show])}
      </TableCell>
    </>
  );
  return (
    <Table
      aria-label="Figures"
      size="sm"
      stickyHeader="page"
      containerClassName="rounded-none border-border border-y"
    >
      <TableHeader>
        <TableRow>
          <TableHead className={edges}>{column}</TableHead>
          <TableHead numeric className={`${head} ${ofOrders}`}>
            Orders
          </TableHead>
          <TableHead numeric className={`${head} ${ofPieces}`}>
            Pieces
          </TableHead>
          <TableHead numeric className={`${head} ${atEdge} @max-lg/records:w-31`}>
            Sales
          </TableHead>
          <TableHead numeric className={`${head} @max-2xl/records:hidden print:table-cell`}>
            One order
          </TableHead>
          <TableHead numeric className={`${head} @max-lg/records:hidden print:table-cell`}>
            Share
          </TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {data
          ? data.rows.map((row) => (
              <TableRow key={row.id}>
                <TableHead
                  scope="row"
                  className={`${edges} font-normal text-foreground @max-lg/records:whitespace-normal`}
                >
                  {nameOf(row)}
                </TableHead>
                {cells(row)}
              </TableRow>
            ))
          : Array.from({ length: 4 }, (_, at) => (
              // biome-ignore lint/suspicious/noArrayIndexKey: grey lines have nothing else
              <TableRow key={at}>
                <TableCell colSpan={6} className={edges}>
                  <span className="flex h-[1lh] items-center">
                    <Skeleton className="h-3.5 w-4/5" />
                  </span>
                </TableCell>
              </TableRow>
            ))}
      </TableBody>
      <TableFooter>
        <TableRow className="font-semibold">
          <TableHead scope="row" className={`${edges} font-semibold text-foreground`}>
            Together
          </TableHead>
          {total ? (
            cells(total, true)
          ) : (
            <TableCell colSpan={5} className={figure}>
              &nbsp;
            </TableCell>
          )}
        </TableRow>
      </TableFooter>
    </Table>
  );
}
