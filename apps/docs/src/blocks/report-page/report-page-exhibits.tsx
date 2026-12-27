import { cn } from "cn";
import {
  BarChart,
  Button,
  type ChartAnnotation,
  downloadText,
  InlineMessage,
  LineChart,
  Skeleton,
  Table,
  TableBody,
  TableCell,
  type TableFileColumn,
  TableFooter,
  TableHead,
  TableHeader,
  TableRow,
  toCsv,
} from "glowyx-ui";
import { DownloadIcon } from "lucide-react";
import { type ReactNode, useId, useMemo } from "react";
import type {
  Amount,
  ChartId,
  labels as ourLabels,
  Repair,
  Report,
  Week,
} from "./report-page-data";
import type { Loaded } from "./report-page-load";
import { totalOf, type Writer } from "./report-page-write";

interface ExhibitProps {
  /** Such as "Figure 2." */
  number: string;
  title: string;
  /** Makes the file of it. Without it there is nothing to download yet. */
  file?: { name: string; text: () => string } | undefined;
  labels: typeof ourLabels;
  className?: string;
  children: (titleId: string) => ReactNode;
}

/** A chart or a table with its number and its title, and its rows to take away. */
function Exhibit({ number, title, file, labels, className, children }: ExhibitProps) {
  const id = useId();
  return (
    <div className={cn("mt-6 flex min-w-0 flex-col gap-3 print:mt-4 print:block", className)}>
      <div className="flex min-h-8 items-center justify-between gap-x-4 print:break-after-avoid">
        <p id={id} className="wrap-anywhere min-w-0 font-medium text-sm" suppressHydrationWarning>
          {number} {title}
        </p>
        {file && (
          <Button
            size="sm"
            variant="ghost"
            className="-me-3 shrink-0 print:hidden"
            aria-label={labels.download(title)}
            onClick={() => downloadText(file.text(), file.name)}
          >
            <DownloadIcon />
            {labels.file}
          </Button>
        )}
      </div>
      {children(id)}
    </div>
  );
}

interface CommonProps {
  number: string;
  labels: typeof ourLabels;
  write: Writer;
  /** What the names of the files begin with. */
  fileName: string;
}

/** The weeks of this span of time next to those of a year before. */
export function WeeksChart({
  chart,
  part,
  mark,
  number,
  labels,
  write,
  fileName,
  locale,
}: CommonProps & {
  chart: ChartId;
  part: Loaded<readonly Week[]>;
  mark: Report["mark"];
  locale: string;
}) {
  const title = chart === "visits" ? labels.visitsChart : labels.heatChart;
  const unit = chart === "visits" ? labels.visitsUnit : labels.heatUnit;
  const weeks = part.value;
  const rows = useMemo(
    () => (weeks ?? []).map((row) => ({ ...row, week: write.shortDay(row.week) })),
    [weeks, write],
  );
  const at = mark && weeks?.some(({ week }) => week === mark.week) && write.shortDay(mark.week);
  const marks: ChartAnnotation[] =
    mark && at ? [{ type: "band", axis: "index", from: at, to: at, label: mark.label }] : [];
  const common = {
    data: rows,
    index: "week",
    series: [
      { key: "now", label: labels.now, color: "var(--primary)" },
      { key: "before", label: labels.before, color: "var(--muted-foreground)" },
    ],
    label: title,
    // The sentence before it says what it shows.
    summary: false,
    indexLabel: labels.week,
    noValueLabel: labels.noValue,
    emptyLabel: labels.noWeeks,
    locale,
    annotations: marks,
    // The mark is one week long, so its first day says it all.
    text: { between: "{from}" },
    // So that it finds room on a sheet that has begun.
    className: "print:h-52",
  } as const;
  const columns: TableFileColumn<Week>[] = [
    { label: labels.week, value: ({ week }) => week },
    { label: `${unit}: ${labels.now}`, value: ({ now }) => now },
    { label: `${unit}: ${labels.before}`, value: ({ before }) => before },
  ];
  return (
    <Exhibit
      number={number}
      title={title}
      labels={labels}
      className="print:break-inside-avoid"
      file={weeks && { name: `${fileName}-${chart}.csv`, text: () => toCsv(weeks, columns) }}
    >
      {() =>
        weeks ? (
          chart === "visits" ? (
            <BarChart {...common} />
          ) : (
            <LineChart {...common} />
          )
        ) : part.isLoading ? (
          <div role="status">
            <span className="sr-only">{labels.loadingChart}</span>
            <Skeleton className="h-64 w-full" />
          </div>
        ) : (
          <div className="flex min-h-40 flex-col items-center justify-center gap-3 rounded-lg border border-border border-dashed p-4 print:min-h-0">
            <InlineMessage tone="error" role="alert">
              {labels.failedChart}
            </InlineMessage>
            <Button size="sm" variant="outline" className="print:hidden" onClick={part.reload}>
              {labels.retry}
            </Button>
          </div>
        )
      }
    </Exhibit>
  );
}

/** Paper has no scrolling, and a box that could would keep the head of its table off the second page. */
const onPaper = "print:overflow-visible";

/** Income and costs with their sums, and what is left. */
export function MoneyTable({
  income,
  costs,
  number,
  labels,
  write,
  fileName,
}: CommonProps & { income: readonly Amount[]; costs: readonly Amount[] }) {
  const groups = [
    { id: "income", title: labels.income, rows: income, sumLabel: labels.sumIncome },
    { id: "costs", title: labels.costs, rows: costs, sumLabel: labels.sumCosts },
  ].map((group) => ({ ...group, sum: { label: group.sumLabel, ...totalOf(group.rows) } }));
  const [taken, spent] = groups.map(({ sum }) => sum);
  const result = {
    label: labels.result,
    now: (taken?.now ?? 0) - (spent?.now ?? 0),
    before: (taken?.before ?? 0) - (spent?.before ?? 0),
  };
  const file = () =>
    toCsv(
      [...groups.flatMap(({ rows, sum }) => [...rows, sum]), result],
      [
        { label: labels.what, value: ({ label }) => label },
        { label: labels.now, value: ({ now }) => now },
        { label: labels.before, value: ({ before }) => before },
        { label: labels.difference, value: ({ now, before }) => now - before },
      ],
    );
  const cells = ({ now, before }: Pick<Amount, "now" | "before">) => (
    <>
      <TableCell numeric suppressHydrationWarning>
        {write.money(now)}
      </TableCell>
      <TableCell numeric suppressHydrationWarning>
        {write.money(before)}
      </TableCell>
      <TableCell numeric suppressHydrationWarning>
        {write.difference(now - before)}
      </TableCell>
    </>
  );
  return (
    <Exhibit
      number={number}
      title={labels.moneyTable}
      labels={labels}
      file={{ name: `${fileName}-money.csv`, text: file }}
    >
      {(id) => (
        <Table size="sm" aria-labelledby={id} containerClassName={onPaper}>
          <TableHeader>
            <TableRow>
              <TableHead>{labels.what}</TableHead>
              <TableHead numeric>{labels.now}</TableHead>
              <TableHead numeric>{labels.before}</TableHead>
              <TableHead numeric>{labels.difference}</TableHead>
            </TableRow>
          </TableHeader>
          {groups.map(({ id: group, title, rows, sum }) => (
            <TableBody key={group} className="print:break-inside-avoid">
              <TableRow>
                <TableHead scope="rowgroup" colSpan={4} className="pt-3 text-foreground">
                  {title}
                </TableHead>
              </TableRow>
              {rows.map((row) => (
                <TableRow key={row.id}>
                  <TableHead scope="row" className="font-normal text-foreground">
                    {row.label}
                  </TableHead>
                  {cells(row)}
                </TableRow>
              ))}
              <TableRow className="font-medium">
                <TableHead scope="row" className="text-foreground">
                  {sum.label}
                </TableHead>
                {cells(sum)}
              </TableRow>
            </TableBody>
          ))}
          <TableFooter className="print:table-row-group">
            <TableRow>
              <TableHead scope="row" className="text-foreground">
                {result.label}
              </TableHead>
              {cells(result)}
            </TableRow>
          </TableFooter>
        </Table>
      )}
    </Exhibit>
  );
}

/** Every repair, in as many pages as it takes. */
export function RepairsTable({
  repairs,
  total,
  number,
  labels,
  write,
  fileName,
}: CommonProps & {
  repairs: readonly Repair[];
  /** What they cost in all, for people who may see it. */
  total: number | undefined;
}) {
  const wide = "hidden @2xl/report:table-cell print:table-cell";
  const columns: TableFileColumn<Repair>[] = [
    { label: labels.day, value: ({ day }) => day },
    { label: labels.what, value: ({ what }) => what },
    { label: labels.place, value: ({ place }) => place },
    { label: labels.by, value: ({ by }) => by },
    ...(total === undefined
      ? []
      : [{ label: labels.cost, value: ({ cost }: Repair) => cost ?? null }]),
  ];
  return (
    <Exhibit
      number={number}
      title={labels.repairsTable}
      labels={labels}
      file={{ name: `${fileName}-repairs.csv`, text: () => toCsv(repairs, columns) }}
    >
      {(id) => (
        <Table size="sm" aria-labelledby={id} containerClassName={onPaper}>
          <TableHeader>
            <TableRow>
              <TableHead>{labels.day}</TableHead>
              <TableHead>{labels.what}</TableHead>
              <TableHead className={wide}>{labels.place}</TableHead>
              <TableHead className={wide}>{labels.by}</TableHead>
              {total !== undefined && <TableHead numeric>{labels.cost}</TableHead>}
            </TableRow>
          </TableHeader>
          <TableBody>
            {repairs.map(({ id: repair, day, what, place, by, cost }) => (
              <TableRow key={repair} className="align-top print:break-inside-avoid">
                <TableCell className="whitespace-nowrap align-top">
                  <time dateTime={day} suppressHydrationWarning>
                    {write.shortDay(day)}
                  </time>
                </TableCell>
                <TableCell className="wrap-anywhere min-w-32 align-top">
                  {what}
                  {/* On a phone the two columns after it stand here. */}
                  <span className="block text-muted-foreground @2xl/report:hidden print:hidden">
                    {place}, {by}
                  </span>
                </TableCell>
                <TableCell className={cn("align-top", wide)}>{place}</TableCell>
                <TableCell className={cn("align-top", wide)}>{by}</TableCell>
                {total !== undefined && (
                  <TableCell numeric className="align-top" suppressHydrationWarning>
                    {cost === undefined ? null : write.money(cost)}
                  </TableCell>
                )}
              </TableRow>
            ))}
          </TableBody>
          {total !== undefined && (
            // A foot would stand on every page of paper, as if it were the sum of that page.
            <TableFooter className="print:table-row-group">
              <TableRow>
                <TableHead scope="row" colSpan={2} className="text-foreground">
                  {labels.sum}
                </TableHead>
                <TableCell className={wide} />
                <TableCell className={wide} />
                <TableCell numeric suppressHydrationWarning>
                  {write.money(total)}
                </TableCell>
              </TableRow>
            </TableFooter>
          )}
        </Table>
      )}
    </Exhibit>
  );
}
