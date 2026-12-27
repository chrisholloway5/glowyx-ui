"use client";

import { cn } from "cn";
import {
  ActiveFilters,
  Button,
  buttonVariants,
  type DataColumn,
  DataTable,
  DataTableBulkBar,
  type DataTableBulkSelection,
  DataTableCards,
  DataTableColumns,
  DataTableExport,
  DataTableFilters,
  DataTableLayout,
  DataTablePagination,
  DataTableRefresh,
  DataTableSearch,
  type DataTableState,
  DataTableToolbar,
  DataTableViews,
  EmptyState,
  EmptyStateActions,
  EmptyStateDescription,
  EmptyStateMedia,
  EmptyStateTitle,
  IconButton,
  InlineMessage,
  Link,
  Menu,
  MenuContent,
  MenuGroup,
  MenuGroupLabel,
  MenuItem,
  MenuLinkItem,
  MenuRadioGroup,
  MenuRadioItem,
  MenuSeparator,
  MenuTrigger,
  PageHeader,
  PageHeaderAction,
  PageHeaderActions,
  PageHeaderDescription,
  PageHeaderTitle,
  SelectionBarAction,
  type TableView,
  useDataTable,
  useRemembered,
  useSavedViews,
} from "glowyx-ui";
import {
  EllipsisIcon,
  ListIcon,
  PencilIcon,
  PlusIcon,
  SearchXIcon,
  TagIcon,
  Trash2Icon,
} from "lucide-react";
import {
  type ComponentPropsWithoutRef,
  type ReactElement,
  type ReactNode,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { type ListAddressOptions, useListAddress } from "./table-screen-address";
import { ChangeQuestion, ChangeStrip, useChange } from "./table-screen-change";
import { cardColumns, columnsOf, hiddenAtFirst } from "./table-screen-columns";
import {
  type Delivery,
  type ListAnswer,
  type ListChange,
  type ListQuery,
  type ListServer,
  type Outcome,
  currency as ourCurrency,
  depots as ourDepots,
  labels as ourLabels,
  locale as ourLocale,
  states as ourStates,
  views as ourViews,
  type State,
  type Target,
  text,
} from "./table-screen-data";
import { useList } from "./table-screen-load";
import { sampleFirst, sampleNote, sampleServer } from "./table-screen-sample";

const sizes = ["sm", "md", "lg"] as const;
type Size = (typeof sizes)[number];
const pageSizes = [25, 50, 100];
const none: readonly Delivery[] = [];

/** What a dialog of your own gets to change many rows, such as Bulk Change. */
export interface Changing {
  target: Target;
  /** How many rows that are. */
  count: number;
  /** Those of them that have been on the page. For all that match, that is only a part. */
  rows: readonly Delivery[];
}

export interface TableScreenProps extends Omit<ComponentPropsWithoutRef<"section">, "title"> {
  title?: ReactNode;
  /** Your server. Without it the section shows a sample that changes nothing. */
  server?: ListServer;
  /** The first page, for the query in `address`. Without it the list is loaded in the browser. */
  first?: ListAnswer;
  /** The query of the page's address as your server has it: the page's `searchParams`. */
  address?: ListAddressOptions<Delivery>["initial"];
  /** Stands before each name in the address, where the page has another list. */
  prefix?: string;
  /** Writes the address in place of `window.history`, for a router that keeps a state of its own. */
  navigate?: ListAddressOptions<Delivery>["navigate"];
  /** The views that everybody begins with. People can add some of their own. */
  views?: readonly TableView[];
  /** Under this name the browser keeps somebody's own views and the height of the rows. */
  storageKey?: string;
  /** The ids of columns that whoever is signed in may not see. Your server has to leave them out as well. */
  withheld?: readonly string[];
  states?: typeof ourStates;
  depots?: readonly string[];
  /** Where a new one is made. `null` for people who may not. */
  newHref?: string | null;
  /** The page of one record. */
  hrefOf?: (id: string) => string;
  /** Draws the links with your router's own: `({ href }) => <NextLink href={href} />`. */
  renderLink?: (link: { href: string }) => ReactElement;
  /** Adds Change… for the ticked rows, and draws its dialog. Call `done` with whether anything was changed. */
  renderChange?: (changing: Changing, done: (isChanged: boolean) => void) => ReactNode;
  /** Another number loads the list again, such as after a change that was made elsewhere on the page. */
  revision?: number;
  currency?: string;
  /** The level of the title. Default 1. */
  headingLevel?: 1 | 2 | 3;
  labels?: Partial<typeof ourLabels>;
  locale?: string;
}

/** A page for a long list: search, filters, views, columns, pages, and a change to one row or to many. */
export function TableScreen({
  title = text.title,
  server: ownServer,
  first: ownFirst,
  address,
  prefix,
  navigate,
  views: givenViews = ourViews,
  storageKey = "deliveries",
  withheld = noIds,
  states = ourStates,
  depots = ourDepots,
  newHref = "#new",
  hrefOf = (id) => `#${id}`,
  renderLink,
  renderChange,
  revision = 0,
  currency = ourCurrency,
  headingLevel = 1,
  labels: ownLabels,
  locale = ourLocale,
  className,
  ...props
}: TableScreenProps) {
  const labels = useMemo(() => ({ ...ourLabels, ...ownLabels }), [ownLabels]);
  const server = ownServer ?? sampleServer;
  const mayChange = server.change !== undefined;
  const numbers = useMemo(() => new Intl.NumberFormat(locale), [locale]);
  const write = (count: number) => numbers.format(count);
  const Heading = `h${headingLevel}` as "h1";
  const Below = `h${headingLevel + 1}` as "h2";

  // ---- What it lists, by the address.

  // By what is in it, as an array written in the props is another one in every render.
  const hiddenFrom = withheld.join("\n");
  const columns = useMemo(
    () =>
      columnsOf({
        labels,
        states,
        depots,
        withheld: hiddenFrom.split("\n"),
        locale,
        currency,
      }),
    [labels, states, depots, hiddenFrom, locale, currency],
  );
  const stored = useSavedViews({ storageKey: `${storageKey}-views`, defaults: givenViews });
  const views = stored.views.filter((view) => isAllowed(view, columns));
  const [allView] = givenViews;
  const defaults = useMemo(
    () => ({ ...allView?.state, pageSize: 25, hidden: hiddenAtFirst }),
    [allView],
  );
  const place = useListAddress({
    columns,
    defaults,
    pageSizes,
    prefix,
    initial: address,
    navigate,
  });
  const { search, filters, sort, page, pageSize } = place.state;
  const query: ListQuery = { search, filters, sort, page, pageSize };
  const [first] = useState(() => ownFirst ?? (ownServer ? undefined : sampleFirst(query)));
  const list = useList(query, { find: server.find, first, revision });
  const { answer, isLoading } = list;
  const rows = answer?.rows ?? none;

  const table = useDataTable({
    mode: "server",
    rows,
    // Until its answer is there, nobody knows whether there is such a page.
    rowCount: isLoading && answer ? Math.max(answer.count, page * Number(pageSize)) : answer?.count,
    columns,
    getRowId: ({ id }) => id,
    selectionMode: mayChange ? "multiple" : "none",
    state: place.state,
    defaultState: defaults,
    onStateChange: (next, change) => {
      if (isOnlyHere(change)) return;
      // Back leads to the list as it was before, but not through each letter of a search.
      place.setState(next, change === "search" ? "replace" : "push");
    },
    locale,
  });

  // The last page is gone when all on it were deleted.
  const lastPage = Math.max(1, Math.ceil((answer?.count ?? 0) / Number(pageSize)));
  const isPast = !isLoading && answer !== undefined && page > lastPage;
  const state = place.state;
  useEffect(() => {
    if (isPast) place.setState({ ...state, page: lastPage }, "replace");
  });

  /** All rows that have been here, for the versions of those that are ticked on other pages. */
  const seen = useRef(new Map<string, Delivery>());
  useEffect(() => {
    for (const row of rows) seen.current.set(row.id, row);
  }, [rows]);

  // ---- What can be done with it.

  const frame = useRef<HTMLDivElement>(null);
  const height = useRemembered<Size>(`${storageKey}-rows`, {
    defaultValue: "md",
    parse: (raw) => sizes.find((size) => size === raw),
  });
  const [changing, setChanging] = useState<Changing>();

  function onSettled(target?: Target, outcome?: Outcome) {
    list.reload();
    if (!target) return;
    const failed = (outcome?.failed ?? []).map(({ id }) => id);
    const done = "ids" in target ? target.ids.filter((id) => !failed.includes(id)) : [];
    table.setState({
      allMatching: false,
      // What was refused stays ticked, to be tried again.
      selected: "ids" in target ? table.state.selected.filter((id) => !done.includes(id)) : failed,
    });
  }
  const change = useChange({
    server,
    isStill: (asked) => JSON.stringify(asked) === JSON.stringify({ search, filters }),
    onSettled,
    notCounted: labels.notCounted,
    noneLeft: labels.ask.none,
    refused: labels.refused,
  });

  const targetOf = (ids: readonly string[]): Target => ({
    ids,
    versions: Object.fromEntries(
      ids.flatMap((id) => {
        const row = seen.current.get(id);
        return row ? [[id, row.version]] : [];
      }),
    ),
  });
  const picked = ({ ids, allMatching, count = 0 }: DataTableBulkSelection): Target =>
    allMatching ? { query: { search, filters }, count } : targetOf(ids);

  const shared = {
    table,
    size: height.value,
    label: labels.list,
    locale,
    renderLink,
    rowHref: ({ id }: Delivery) => hrefOf(id),
    loading: isLoading,
    loadingRows: Math.min(Number(pageSize), 50),
    error: list.isFailed ? (answer ? labels.failedOver : labels.failed) : undefined,
    onRetry: list.reload,
    labels: labels.table,
    empty: (
      <EmptyState>
        <EmptyStateMedia>
          <ListIcon />
        </EmptyStateMedia>
        <EmptyStateTitle render={<Below />}>{labels.empty}</EmptyStateTitle>
        <EmptyStateDescription>{labels.emptyText}</EmptyStateDescription>
        {newHref !== null && (
          <EmptyStateActions>
            <Link
              href={newHref}
              render={renderLink?.({ href: newHref })}
              className={buttonVariants()}
            >
              <PlusIcon />
              {labels.add}
            </Link>
          </EmptyStateActions>
        )}
      </EmptyState>
    ),
    noMatches: (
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
    ),
    rowActions: (row: Delivery) => (
      <RowMenu
        row={row}
        labels={labels}
        states={states}
        href={hrefOf(row.id)}
        renderLink={renderLink}
        isBusy={change.isBusy}
        onChange={mayChange ? (next) => void change.start(targetOf([row.id]), next) : undefined}
      />
    ),
  };

  return (
    <section
      aria-label={typeof title === "string" ? title : undefined}
      {...props}
      className={cn(
        "@container/screen flex w-full min-w-0 flex-col gap-4 p-4 text-foreground in-data-[slot=dashboard]:p-0 @2xl:p-6",
        className,
      )}
    >
      <PageHeader>
        <PageHeaderTitle render={<Heading />}>{title}</PageHeaderTitle>
        {/* As high while nobody knows the number. */}
        <PageHeaderDescription className="tabular-nums" suppressHydrationWarning>
          {answer ? labels.count(write(answer.count), answer.count === 1) : "\u00a0"}
        </PageHeaderDescription>
        {newHref !== null && (
          <PageHeaderActions>
            <PageHeaderAction
              main
              icon={<PlusIcon />}
              href={newHref}
              {...(renderLink && { render: renderLink({ href: newHref }) })}
            >
              {labels.add}
            </PageHeaderAction>
          </PageHeaderActions>
        )}
      </PageHeader>

      <DataTableViews
        table={table}
        {...stored}
        views={views.map((view) => ({ ...view, count: answer?.views?.[view.id] }))}
        value={views.some(({ id }) => id === place.view) ? place.view : views[0]?.id}
        onValueChange={(view) => place.setView(view === views[0]?.id ? undefined : view)}
        size="sm"
        locale={locale}
        labels={labels.views}
        className="print:hidden"
      />

      <div className="flex min-w-0 flex-col print:hidden">
        <DataTableToolbar>
          <DataTableSearch
            table={table}
            label={labels.search}
            placeholder={labels.searchHint}
            clearLabel={labels.clearSearch}
            className="@max-xl/data-table-toolbar:basis-32 @xl/data-table-toolbar:max-w-60 @xl/data-table-toolbar:basis-48"
          />
          <DataTableFilters
            table={table}
            counts={answer?.counts ?? "none"}
            labels={labels.filters}
            label={labels.filters.filters}
            locale={locale}
            // Beside the search and the buttons where there is room for all, and else on a line of its own.
            // On a phone one button beside the search. It has a width, since what is in it gives it none.
            className="w-auto min-w-0 @max-xl/data-table-toolbar:w-34 @max-xl/data-table-toolbar:shrink-0 @max-xl/data-table-toolbar:[&>button]:w-full @5xl/data-table-toolbar:flex-1 @xl/data-table-toolbar:@max-5xl/data-table-toolbar:order-last @xl/data-table-toolbar:@max-5xl/data-table-toolbar:basis-full"
          />
          <div className="ms-auto flex flex-wrap items-center gap-2">
            <DataTableRefresh
              onRefresh={list.reload}
              refreshing={isLoading && answer !== undefined}
              label={labels.refresh}
              refreshedLabel={labels.refreshed}
            />
            {server.all && (
              <DataTableExport
                table={table}
                label={labels.export}
                fileName={labels.fileName}
                formats={["csv", "json", "copy"]}
                loadAll={async (asked, { scope, signal }) => {
                  const { search, filters, sort, selected, allMatching } = asked;
                  const ids = scope === "selected" && !allMatching ? { ids: selected } : {};
                  return (await server.all?.({ search, filters, sort }, { ...ids, signal })) ?? [];
                }}
                labels={labels.file}
                locale={locale}
              />
            )}
            <DataTableColumns
              table={table}
              label={labels.columnsButton}
              density={{ value: height.value, onValueChange: height.setValue }}
              labels={labels.columns}
              moveLabels={labels.move}
              locale={locale}
            />
          </div>
        </DataTableToolbar>
        <ActiveFilters
          table={table}
          label={labels.filters.active}
          labels={labels.filters}
          words={labels.words}
          locale={locale}
          className={filters.length > 0 ? "mt-3" : undefined}
        />
      </div>

      {list.isSlow && (
        <InlineMessage tone="info" role="status">
          {labels.slow}
        </InlineMessage>
      )}

      <div
        ref={frame}
        // The focus comes here when what had it is gone.
        tabIndex={-1}
        className="flex min-w-0 flex-col gap-4 focus-visible:outline-hidden"
      >
        <DataTableLayout
          table={
            <DataTable
              {...shared}
              stickyHeader="page"
              rowTone={({ late }) => (late ? "error" : "default")}
            />
          }
          cards={
            <DataTableCards
              {...shared}
              columns={cardColumns}
              headingLevel={(headingLevel + 1) as 2 | 3 | 4}
            />
          }
        />
        <div className="pointer-events-none sticky bottom-[calc(var(--glowyx-inset-bottom,0px)+env(safe-area-inset-bottom)+1rem)] z-20 flex flex-col items-center gap-2 empty:hidden print:hidden">
          <ChangeStrip
            change={change}
            labels={labels}
            states={states}
            write={write}
            list={frame}
            note={ownServer ? undefined : sampleNote}
          />
          {mayChange && (
            <DataTableBulkBar
              table={table}
              label={labels.bar}
              labels={labels.picked}
              locale={locale}
            >
              {(selection) => (
                <>
                  <Menu>
                    <MenuTrigger
                      render={<SelectionBarAction icon={<TagIcon />} loading={change.isBusy} />}
                    >
                      {labels.markAs}
                    </MenuTrigger>
                    <MenuContent side="top">
                      {Object.entries(states).map(([state, { label }]) => (
                        <MenuItem
                          key={state}
                          onClick={() =>
                            void change.start(picked(selection), {
                              kind: "state",
                              state: state as State,
                            })
                          }
                        >
                          {label}
                        </MenuItem>
                      ))}
                    </MenuContent>
                  </Menu>
                  {renderChange && (
                    <SelectionBarAction
                      icon={<PencilIcon />}
                      onClick={() => {
                        const { ids, allMatching, count = 0 } = selection;
                        const known = allMatching ? rows : ids.map((id) => seen.current.get(id));
                        setChanging({
                          target: picked(selection),
                          count,
                          rows: known.filter((row) => row !== undefined),
                        });
                      }}
                    >
                      {labels.change}
                    </SelectionBarAction>
                  )}
                  <SelectionBarAction
                    icon={<Trash2Icon />}
                    variant="destructive"
                    onClick={() => void change.start(picked(selection), { kind: "delete" })}
                  >
                    {labels.delete}
                  </SelectionBarAction>
                </>
              )}
            </DataTableBulkBar>
          )}
        </div>
      </div>

      {answer && answer.count > 0 && (
        <DataTablePagination
          table={table}
          pageSizes={pageSizes}
          loading={isLoading}
          label={labels.pages}
          labels={labels.paging}
          locale={locale}
          showSelected={false}
          className="print:hidden"
        />
      )}

      <ChangeQuestion change={change} labels={labels} states={states} write={write} />
      {changing &&
        renderChange?.(changing, (isChanged) => {
          setChanging(undefined);
          if (isChanged) onSettled(changing.target);
        })}
    </section>
  );
}

const noIds: readonly string[] = [];

/** What is ticked, opened or made wider is nobody's business but that of whoever sits there. */
const isOnlyHere = (change: keyof DataTableState | "several") =>
  ["selected", "allMatching", "expanded", "widths", "pinnedRows"].includes(change);

/** A view that asks for a column which nobody here may see would show something else than its name says. */
function isAllowed({ state }: TableView, columns: readonly DataColumn<Delivery>[]) {
  const used = [
    ...(state.filters ?? []).map(({ field }) => field),
    ...(state.sort ?? []).map(({ column }) => column),
  ];
  return used.every((id) => columns.some((column) => column.id === id));
}

function RowMenu({
  row,
  labels,
  states,
  href,
  renderLink,
  isBusy,
  onChange,
}: {
  row: Delivery;
  labels: typeof ourLabels;
  states: typeof ourStates;
  href: string;
  renderLink: TableScreenProps["renderLink"];
  isBusy: boolean;
  onChange: ((change: ListChange) => void) | undefined;
}) {
  return (
    <Menu>
      <MenuTrigger
        render={
          <IconButton size="sm" variant="ghost" label={labels.rowMenu(row.id)}>
            <EllipsisIcon />
          </IconButton>
        }
      />
      <MenuContent align="end">
        <MenuLinkItem href={href} render={renderLink?.({ href })}>
          {labels.open}
        </MenuLinkItem>
        {onChange && (
          <>
            <MenuSeparator />
            <MenuGroup>
              <MenuGroupLabel>{labels.markAs}</MenuGroupLabel>
              <MenuRadioGroup
                value={row.state}
                onValueChange={(state: State) => {
                  if (state !== row.state) onChange({ kind: "state", state });
                }}
              >
                {Object.entries(states).map(([state, { label }]) => (
                  <MenuRadioItem key={state} value={state} disabled={isBusy} closeOnClick>
                    {label}
                  </MenuRadioItem>
                ))}
              </MenuRadioGroup>
            </MenuGroup>
            <MenuSeparator />
            <MenuItem
              variant="destructive"
              disabled={isBusy}
              onClick={() => onChange({ kind: "delete" })}
            >
              <Trash2Icon />
              {labels.delete}
            </MenuItem>
          </>
        )}
      </MenuContent>
    </Menu>
  );
}
