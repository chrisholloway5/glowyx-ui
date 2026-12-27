import {
  type ActivityEntry,
  ActivityFeed,
  BarChart,
  ChartPanel,
  ChartPanelContent,
  ChartPanelDescription,
  ChartPanelHeader,
  ChartPanelTitle,
  ChartTable,
  type DataColumn,
  DataTable,
  DataTableCards,
  DataTableLayout,
  DateCell,
  EmptyState,
  EmptyStateDescription,
  EmptyStateTitle,
  FileItem,
  formatDate,
  Meter,
  MeterLabel,
  MeterValue,
  NumberCell,
  Status,
  useDataTable,
} from "glowyx-ui";
import { useMemo, useState } from "react";
import type {
  Fact,
  Happening,
  Machine,
  Month,
  labels as ourLabels,
  Paper,
  RecordServer,
  Service,
} from "./record-page-data";
import { factName, readable, type Writing } from "./record-page-facts";
import { inTime, type Loaded } from "./record-page-load";
import { Panel, PartState } from "./record-page-panel";

interface PartProps extends Writing {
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

/** Every service, the newest first. */
export function Services({
  part,
  withheld,
  labels,
  headingLevel,
  locale,
  currency,
}: PartProps & { part: Loaded<readonly Service[]>; withheld: readonly string[] }) {
  const Heading = `h${headingLevel}` as "h2";
  const isCostHidden = withheld.includes("cost");
  const columns = useMemo(() => {
    const all: DataColumn<Service>[] = [
      {
        id: "day",
        header: labels.day,
        sortable: true,
        minWidth: 112,
        cell: ({ day }) => <DateCell value={day} locale={locale} />,
      },
      { id: "what", header: labels.what, rowHeader: true, minWidth: 200 },
      { id: "by", header: labels.by, sortable: true, minWidth: 128 },
      {
        id: "hours",
        header: labels.counter,
        align: "end",
        sortable: true,
        cell: ({ hours }) => <NumberCell value={hours} locale={locale} />,
      },
      {
        id: "cost",
        header: labels.cost,
        align: "end",
        sortable: true,
        cell: ({ cost }) => (
          <NumberCell value={cost} format={{ style: "currency", currency }} locale={locale} />
        ),
      },
    ];
    return all.filter(({ id }) => id !== "cost" || !isCostHidden);
  }, [labels, locale, currency, isCostHidden]);
  const table = useDataTable({
    rows: part.value ?? none,
    columns,
    getRowId: ({ id }) => id,
    defaultState: { sort: [{ column: "day", direction: "descending" }], pageSize: "all" },
    locale,
  });
  const shared = {
    table,
    label: labels.serviceList,
    loading: part.isLoading,
    loadingRows: 9,
    error: part.isFailed ? (part.value ? labels.failedOver : labels.failed) : undefined,
    onRetry: part.reload,
    labels: labels.table,
    locale,
    empty: (
      <EmptyState>
        <EmptyStateTitle render={<Heading />}>{labels.noServices}</EmptyStateTitle>
        <EmptyStateDescription>{labels.noServicesText}</EmptyStateDescription>
      </EmptyState>
    ),
  };
  return (
    <DataTableLayout
      table={<DataTable {...shared} />}
      cards={
        <DataTableCards
          {...shared}
          columns={{ title: "what", subtitle: "day" }}
          headingLevel={headingLevel}
        />
      }
    />
  );
}
const none: readonly Service[] = [];

/** The papers, with the day on which they run out. */
export function Papers({
  part,
  labels,
  headingLevel,
  locale,
}: PartProps & { part: Loaded<readonly Paper[]> }) {
  const Heading = `h${headingLevel}` as "h2";
  const today = new Date().toISOString().slice(0, 10);
  if (part.value?.length === 0)
    return (
      <EmptyState>
        <EmptyStateTitle render={<Heading />}>{labels.noPapers}</EmptyStateTitle>
        <EmptyStateDescription>{labels.noPapersText}</EmptyStateDescription>
      </EmptyState>
    );
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <PartState part={part} labels={labels} lines={5} />
      {part.value && (
        <ul className="flex min-w-0 flex-col gap-2">
          {part.value.map(({ id, name, bytes, href, until }) => (
            <li key={id}>
              <FileItem
                name={name}
                bytes={bytes}
                href={href}
                locale={locale}
                detail={
                  until === null ? (
                    labels.always
                  ) : until < today ? (
                    <span className="font-medium text-foreground" suppressHydrationWarning>
                      {labels.expired(formatDate(until, { locale }))}
                    </span>
                  ) : (
                    <span suppressHydrationWarning>
                      {labels.valid(formatDate(until, { locale }))}
                    </span>
                  )
                }
              />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export type HistoryPage = Awaited<ReturnType<RecordServer["history"]>>;

/** Who did what, the newest first. Older ones come with a press. */
export function History({
  part,
  facts,
  onMore,
  labels,
  headingLevel,
  locale,
  currency,
}: PartProps & {
  part: Loaded<HistoryPage>;
  /** Every fact that may be shown, to name what was changed. */
  facts: readonly Fact[];
  onMore: (after: string | undefined, signal: AbortSignal) => Promise<HistoryPage>;
}) {
  /** The pages after the first, as long as that is the same one. */
  const [more, setMore] = useState<{ of: HistoryPage | undefined; page: HistoryPage }>();
  const first = part.value;
  const later = more && more.of === first ? more.page : undefined;
  const entries = [...(first?.entries ?? []), ...(later?.entries ?? [])];
  const hasMore = (later ?? first)?.hasMore ?? false;

  const shown = ({ id, who, at, did, changes = [] }: Happening): ActivityEntry => ({
    id,
    actor: who === null ? null : { name: who },
    action: did,
    time: at,
    changes: changes.flatMap(({ fact: name, from, to }) => {
      const fact = facts.find((one) => one.id === name);
      if (!fact) return [];
      const write = (value: string) => readable(fact, value, { locale, currency });
      return [{ field: factName(fact), from: write(from), to: write(to) }];
    }),
  });
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <PartState part={part} labels={labels} lines={6} />
      {first && (
        <ActivityFeed
          items={entries.map(shown)}
          label={labels.tabs.history}
          labels={labels.feed}
          headingLevel={headingLevel}
          relative={false}
          locale={locale}
          hasMore={hasMore}
          onLoadMore={async ({ signal }) => {
            const next = await inTime(onMore(entries.at(-1)?.id, signal));
            setMore((last) => ({
              of: first,
              page: {
                entries: [...(last?.of === first ? last.page.entries : []), ...next.entries],
                hasMore: next.hasMore,
              },
            }));
          }}
        />
      )}
    </div>
  );
}
