import {
  type ActivityEntry,
  ActivityFeed,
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
  NumberCell,
  useDataTable,
} from "glowyx-ui";
import { useMemo, useState } from "react";
import type { Fact, Happening, Paper, RecordServer, Service } from "./record-page-data";
import { factName, readable } from "./record-page-facts";
import { inTime, type Loaded } from "./record-page-load";
import type { PartProps } from "./record-page-overview";
import { PartState } from "./record-page-panel";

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
        sortLabels: { ascending: labels.oldest, descending: labels.newest },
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
        sortLabels: { ascending: labels.lowest, descending: labels.highest },
        cell: ({ hours }) => <NumberCell value={hours} locale={locale} />,
      },
      {
        id: "cost",
        header: labels.cost,
        align: "end",
        sortable: true,
        sortLabels: { ascending: labels.lowest, descending: labels.highest },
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
