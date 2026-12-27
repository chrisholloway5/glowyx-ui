"use client";

import { cn } from "cn";
import {
  Alert,
  AlertActions,
  AlertDescription,
  Button,
  ConfirmDialog,
  DataTable,
  DataTableFilters,
  type DataTableModel,
  DataTablePagination,
  DataTableSearch,
  type DataTableState,
  DataTableToolbar,
  EmptyState,
  EmptyStateActions,
  EmptyStateDescription,
  EmptyStateMedia,
  EmptyStateTitle,
  InlineMessage,
  PageHeader,
  PageHeaderDescription,
  PageHeaderTitle,
  RecordPanel,
  type RecordPanelChangeDetails,
  type TableFeature,
  useDataTable,
  useElementSize,
  useRecordPanel,
  useStableCallback,
} from "glowyx-ui";
import { SearchXIcon, WrenchIcon } from "lucide-react";
import {
  type ComponentPropsWithoutRef,
  type KeyboardEvent,
  type MouseEvent,
  type ReactNode,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { type ListAddressOptions, useListAddress } from "./table-beside-address";
import { columnsOf, hiddenIn } from "./table-beside-columns";
import {
  type ListAnswer,
  type ListQuery,
  currency as ourCurrency,
  groups as ourGroups,
  labels as ourLabels,
  locale as ourLocale,
  states as ourStates,
  type Tool,
  type ToolChange,
  type ToolServer,
  text,
} from "./table-beside-data";
import { heard, useList } from "./table-beside-load";
import { sampleFirst, sampleNote, sampleServer } from "./table-beside-sample";

const none: readonly Tool[] = [];
const noIds: readonly string[] = [];
const defaults: Partial<DataTableState> = {
  sort: [{ column: "name", direction: "ascending" }],
  pageSize: 25,
};
/** The open record has the paper for itself, all of it and without its buttons. */
const paper =
  "print:w-full! print:max-w-none print:border-0 print:*:max-h-none print:**:data-[slot=record-panel-body]:overflow-visible print:**:data-[slot=record-panel-buttons]:hidden print:**:data-[slot=record-panel-edge]:hidden";
/** After so long, in milliseconds, it stops waiting for a record. */
const PATIENCE = 30_000;

export interface TableBesideProps extends Omit<ComponentPropsWithoutRef<"section">, "title"> {
  title?: ReactNode;
  /** Your server. Without it the section shows a sample that changes nothing. */
  server?: ToolServer;
  /** The first page, for the query in `address`. Without it the list is loaded in the browser. */
  first?: ListAnswer;
  /** The query of the page's address as your server has it: the page's `searchParams`. */
  address?: ListAddressOptions<Tool>["initial"];
  /** Stands before each name in the address, where the page has another list. */
  prefix?: string;
  /** Writes the address in place of `window.history`, for a router that keeps a state of its own. */
  navigate?: ListAddressOptions<Tool>["navigate"];
  /** Another number loads the list again, as after a form has added a tool. */
  revision?: number;
  /** The ids of columns that whoever is signed in may not see. Your server has to leave them out as well. */
  withheld?: readonly string[];
  states?: typeof ourStates;
  groups?: readonly string[];
  currency?: string;
  /** The level of the title. Default 1. */
  headingLevel?: 1 | 2 | 3;
  labels?: Partial<typeof ourLabels>;
  locale?: string;
}

/** A list whose chosen record opens beside it, to read and to change one after another. */
export function TableBeside({
  title = text.title,
  server: ownServer,
  first: ownFirst,
  address,
  prefix,
  navigate,
  revision = 0,
  withheld = noIds,
  states = ourStates,
  groups = ourGroups,
  currency = ourCurrency,
  headingLevel = 1,
  labels: ownLabels,
  locale = ourLocale,
  className,
  ...props
}: TableBesideProps) {
  const labels = useMemo(() => ({ ...ourLabels, ...ownLabels }), [ownLabels]);
  const server = ownServer ?? sampleServer;
  const numbers = useMemo(() => new Intl.NumberFormat(locale), [locale]);
  const Heading = `h${headingLevel}` as "h1";
  const Below = `h${headingLevel + 1}` as "h2";

  // ---- The list, by the address.

  const hiddenFrom = withheld.join("\n");
  const columns = useMemo(
    () => columnsOf({ labels, states, groups, withheld: hiddenFrom.split("\n"), locale, currency }),
    [labels, states, groups, hiddenFrom, locale, currency],
  );
  const place = useListAddress({ columns, defaults, prefix, initial: address, navigate });
  const { search, filters, sort, page, pageSize } = place.state;
  const query: ListQuery = { search, filters, sort, page, pageSize };
  const [first] = useState(() => ownFirst ?? (ownServer ? undefined : sampleFirst(query)));
  const list = useList(query, { find: server.find, first, revision });
  const { answer, isLoading } = list;

  /** What has been saved here, until the server says something newer. */
  const [saved, setSaved] = useState<Readonly<Record<string, Tool>>>({});
  const rows = useMemo(
    () => (answer?.rows ?? none).map((row) => newer(row, saved[row.id])),
    [answer, saved],
  );

  const box = useRef<HTMLDivElement>(null);
  const width = useElementSize(box)?.width;
  const room = width && width / rem();
  const hidden = useMemo(() => (room ? hiddenIn(room) : []), [room]);
  const table = useDataTable({
    mode: "server",
    rows,
    // Until its answer is there, nobody knows whether there is such a page.
    rowCount: isLoading && answer ? Math.max(answer.count, page * Number(pageSize)) : answer?.count,
    columns,
    getRowId: ({ id }) => id,
    state: { ...place.state, hidden },
    defaultState: defaults,
    onStateChange: (next, change) => {
      if (!["search", "filters", "sort", "page", "several"].includes(change)) return;
      // Back leads to the list as it was before. A letter of the search is no step of its own, and neither
      // is a page that was turned by going on to the next record.
      const isStep = change !== "search" && !(change === "page" && isWalking.current);
      isWalking.current = false;
      place.setState(next, isStep ? "push" : "replace");
    },
    locale,
  });

  // The last page may be gone, and an address may name one that never was.
  const lastPage = Math.max(1, Math.ceil((answer?.count ?? 0) / Number(pageSize)));
  const isPast = !isLoading && answer !== undefined && page > lastPage;
  const toLastPage = useStableCallback(() =>
    place.setState({ ...place.state, page: lastPage }, "replace"),
  );
  useEffect(() => {
    if (isPast) toLastPage();
  }, [isPast, toLastPage]);

  // ---- The record beside it.

  const [value, setValue] = useState(place.open);
  /** The fields that are open and hold something wrong or not saved. */
  const [writing, setWriting] = useState<readonly string[]>([]);
  const [question, setQuestion] = useState<{ answer: (may: boolean) => void }>();
  /** Set while people go on to the next record: the page that may turn for it is no step of its own. */
  const isWalking = useRef(false);
  /** Something was saved that may change which rows match, and where they stand. */
  const isStale = useRef(false);

  /** What draws a record. It comes with the first one that is opened, and not with the list. */
  const [drawing, setDrawing] = useState<typeof import("./table-beside-record")>();
  const panel = useRecordPanel({
    table,
    value,
    onValueChange(id) {
      setValue(id);
      setWriting([]);
      isWalking.current = false;
      if (id !== place.open) place.setOpen(id);
      // The record stays in the list as long as somebody looks at it, whether it still matches or not.
      if (isStale.current) list.reload();
      isStale.current = false;
    },
    async load(id, { signal }) {
      const answer = inTime(server.open(id, { signal }));
      const [found, file] = await Promise.all([answer, import("./table-beside-record")]);
      setDrawing(file);
      return found;
    },
    canLeave({ reason }) {
      const go = () => {
        isWalking.current = reason === "next-press" || reason === "previous-press";
        return true;
      };
      if (writing.length === 0) return go();
      return new Promise<boolean>((answer) => setQuestion({ answer })).then((may) => {
        if (may) return go();
        // Back has changed the address before anybody was asked.
        if (reason === "history" && value !== null) place.keepOpen(value);
        return false;
      });
    },
  });
  const decide = (may: boolean) => {
    question?.answer(may);
    setQuestion(undefined);
  };
  // Back, a link to another record, or the address that only the browser knows.
  const follow = useStableCallback((id: string | null) => {
    if (id === value) return;
    const details: RecordPanelChangeDetails = { reason: "history", event: undefined };
    if (id === null) panel.close(details);
    else panel.open(id, details);
  });
  useEffect(() => follow(place.open), [place.open, follow]);

  // ---- Saving.

  /** One after the other, each with the version that the one before it has made. */
  const line = useRef<Promise<unknown>>(Promise.resolve());
  const versions = useRef(new Map<string, number>());
  const [lost, setLost] = useState<{ id: string; name: string }>();
  const isShown = useStableCallback((id: string) => id === value);

  async function save(tool: Tool, change: ToolChange) {
    if (!server.save) return;
    setLost(undefined);
    const before = line.current;
    const own = (async () => {
      await before.catch(() => {});
      const version = Math.max(tool.version, versions.current.get(tool.id) ?? 0);
      const { record, isSaved } = heard(
        await inTime(server.save?.(tool.id, change, version) ?? Promise.reject()),
        labels.refused,
      );
      versions.current.set(record.id, record.version);
      setSaved((last) => ({ ...last, [record.id]: record }));
      isStale.current = true;
      if (!isSaved) throw new Error(takenBy(record, change));
    })();
    line.current = own;
    try {
      await own;
    } catch (error) {
      if (!isShown(tool.id)) setLost({ id: tool.id, name: tool.name });
      if (error instanceof Error && error.name === "Error" && error.message) {
        // It may be gone, or be another one by now.
        panel.reload();
        throw error;
      }
      throw new Error(labels.notSaved, { cause: error });
    }
  }
  function takenBy(now: Tool, change: ToolChange): string {
    if (change.state) return labels.takenState(states[now.state].label);
    if (change.rate !== undefined) return labels.taken(now.rate.toFixed(2));
    return labels.taken((change.name === undefined ? now.more?.note : now.name) ?? "");
  }

  const links = useRowLinks((id, event) => panel.open(id, { reason: "row-press", event }));

  return (
    <section
      aria-label={typeof title === "string" ? title : undefined}
      {...props}
      className={cn(
        "flex w-full min-w-0 flex-col gap-4 p-4 text-foreground in-data-[slot=dashboard]:p-0 @2xl:p-6",
        className,
      )}
    >
      <PageHeader>
        <PageHeaderTitle render={<Heading />}>{title}</PageHeaderTitle>
        <PageHeaderDescription className="tabular-nums" suppressHydrationWarning>
          {answer ? labels.count(numbers.format(answer.count), answer.count === 1) : "\u00a0"}
        </PageHeaderDescription>
      </PageHeader>

      <DataTableToolbar className="print:hidden">
        <DataTableSearch
          table={table}
          label={labels.search}
          placeholder={labels.searchHint}
          clearLabel={labels.clearSearch}
        />
        <DataTableFilters
          table={table}
          counts={answer?.counts ?? "none"}
          labels={labels.filters}
          label={labels.filters.filters}
          locale={locale}
          className="w-auto min-w-0"
        />
      </DataTableToolbar>

      {list.isSlow && (
        <InlineMessage tone="info" role="status">
          {labels.slow}
        </InlineMessage>
      )}
      {lost && (
        <Alert variant="error" size="sm">
          <AlertDescription>{labels.notSavedElsewhere(lost.name)}</AlertDescription>
          <AlertActions>
            <Button size="sm" variant="ghost" onClick={() => setLost(undefined)}>
              {labels.dismiss}
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                setLost(undefined);
                panel.open(lost.id);
              }}
            >
              {labels.show}
            </Button>
          </AlertActions>
        </Alert>
      )}

      <div className="flex min-w-0">
        <div
          ref={box}
          className={cn("flex min-w-0 flex-1 flex-col gap-4", value !== null && "print:hidden")}
        >
          <DataTable
            table={table}
            label={labels.list}
            features={[panel.feature, links]}
            rowHref={({ id }) => place.hrefOf(id)}
            stickyHeader="page"
            loading={isLoading}
            loadingRows={Number(pageSize)}
            error={list.isFailed ? (answer ? labels.failedOver : labels.failed) : undefined}
            onRetry={list.reload}
            labels={labels.table}
            locale={locale}
            empty={
              <EmptyState>
                <EmptyStateMedia>
                  <WrenchIcon />
                </EmptyStateMedia>
                <EmptyStateTitle render={<Below />}>{labels.empty}</EmptyStateTitle>
                <EmptyStateDescription>{labels.emptyText}</EmptyStateDescription>
              </EmptyState>
            }
            noMatches={
              <EmptyState live>
                <EmptyStateMedia>
                  <SearchXIcon />
                </EmptyStateMedia>
                <EmptyStateTitle render={<Below />}>{labels.noMatches}</EmptyStateTitle>
                <EmptyStateDescription>{labels.noMatchesText}</EmptyStateDescription>
                <EmptyStateActions>
                  <Button variant="outline" onClick={table.clearFilters}>
                    {labels.clear}
                  </Button>
                </EmptyStateActions>
              </EmptyState>
            }
          />
          {answer && answer.count > 0 && (
            <DataTablePagination
              table={table}
              pageSizes={false}
              loading={isLoading}
              label={labels.pages}
              labels={labels.paging}
              locale={locale}
              className="print:hidden"
            />
          )}
        </div>
        <RecordPanel
          panel={panel}
          title={({ id, name }) => (
            <>
              {name}{" "}
              <span className="whitespace-nowrap font-normal text-muted-foreground text-sm">
                {id}
              </span>
            </>
          )}
          resizable
          className={cn("[--glowyx-record-panel-width:--spacing(116)]", paper)}
          headingLevel={(headingLevel + 1) as 2 | 3 | 4}
          labels={labels.panel}
          locale={locale}
        >
          {(tool) =>
            drawing && (
              <drawing.ToolRecord
                tool={newer(tool, saved[tool.id])}
                labels={labels}
                states={states}
                withheld={withheld}
                note={ownServer || !saved[tool.id] ? undefined : sampleNote}
                onSave={server.save && save}
                onWriting={(field, isWriting) =>
                  setWriting((last) => [
                    ...last.filter((one) => one !== field),
                    ...(isWriting ? [field] : []),
                  ])
                }
                headingLevel={(headingLevel + 1) as 2 | 3 | 4}
                currency={currency}
                locale={locale}
              />
            )
          }
        </RecordPanel>
      </div>

      <ConfirmDialog
        open={question !== undefined}
        onOpenChange={(open) => {
          if (!open) decide(false);
        }}
        title={labels.leave}
        description={labels.leaveText}
        action={labels.leaveAction}
        cancel={labels.stay}
        variant="destructive"
        onConfirm={() => decide(true)}
      />
    </section>
  );
}

const rem = () => Number.parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;

/** The newer one of what the list or the record says and what was saved here. */
const newer = (tool: Tool, saved: Tool | undefined): Tool =>
  saved && saved.version >= tool.version ? { ...tool, ...saved } : tool;

/** Gives up waiting for an answer that doesn't come. */
function inTime<T>(answer: Promise<T>): Promise<T> {
  let timer: ReturnType<typeof setTimeout>;
  const late = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new TypeError("No answer")), PATIENCE);
  });
  return Promise.race([answer, late]).finally(() => clearTimeout(timer));
}

/**
 * Makes each row a link that opens its record here, and in a tab of its own with the keys for that. The arrow
 * keys go from one link to the next.
 */
function useRowLinks(
  onOpen: (id: string, event: Event) => void,
): TableFeature<Tool, DataTableModel<Tool>> {
  const open = useStableCallback(onOpen);
  return useMemo(
    () => ({
      id: "row-links",
      rowProps: ({ id }) =>
        id === undefined
          ? undefined
          : {
              onClick(event: MouseEvent<HTMLElement>) {
                if (event.defaultPrevented || !(event.target as Element).closest("a")) return;
                if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
                event.preventDefault();
                open(id, event.nativeEvent);
              },
              onKeyDown(event: KeyboardEvent<HTMLElement>) {
                const by = event.key === "ArrowDown" ? 1 : event.key === "ArrowUp" ? -1 : 0;
                if (by === 0 || !(event.target as Element).closest("a")) return;
                const all = [
                  ...(event.currentTarget.parentElement?.querySelectorAll("tr a") ?? []),
                ];
                const next = all[all.indexOf(event.target as Element) + by];
                if (!(next instanceof HTMLElement)) return;
                event.preventDefault();
                next.focus();
              },
            },
    }),
    [open],
  );
}
