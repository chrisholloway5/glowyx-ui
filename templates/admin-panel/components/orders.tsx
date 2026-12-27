"use client";

import {
  Button,
  type DataTableBulkSelection,
  DataTablePagination,
  DataTableSearch,
  DataTableToolbar,
  DataTableViews,
  EmptyState,
  EmptyStateActions,
  EmptyStateDescription,
  EmptyStateMedia,
  EmptyStateTitle,
  LocalTime,
  useDataTable,
  useHotkey,
  useSavedViews,
} from "glowyx-ui";
import { ListChecks, Play, SearchX } from "lucide-react";
import dynamic from "next/dynamic";
import { Suspense, useEffect } from "react";
import { orderHref, pages, site } from "@/content/site";
import { act } from "@/lib/act";
import { orderColumns, orderViews, pageSizes, whenOf } from "@/lib/orders";
import {
  allOrders,
  cancelOrders,
  findCustomers,
  findOrders,
  holdOrders,
  type OrderTarget,
  stepOrders,
} from "@/lib/server";
import type { HoldReason, Order } from "@/lib/types";
import { useAnswer } from "@/lib/use-answer";
import { useGo } from "@/lib/use-go";
import { useMe } from "@/lib/use-me";
import { useSearchText } from "@/lib/use-search-text";
import { useSettings } from "@/lib/use-settings";
import { endWalks, FIRST, listOf, readOrders, writeOrders } from "@/lib/walk";
import { LateActiveFilters, LateExport, LateFilters } from "./late-tools";
import { countText, Money, moneyText, numberText } from "./money";
import { DueText, OrderStatus } from "./order-parts";
import { gutter, PageTop } from "./page-top";
import { OPENS, RecordsTable } from "./records-table";

/** What can be done to the rows that are picked. It comes after the page. */
const OrdersBulk = dynamic(() => import("./orders-bulk").then((file) => file.OrdersBulk), {
  ssr: false,
});

const none: Order[] = [];
/** On a phone, a row has its number with the customer below, its state and its total. */
const classes = {
  customer: "@max-lg/records:hidden",
  due: "@max-2xl/records:hidden",
  placed: "@max-4xl/records:hidden",
  pieces: "@max-5xl/records:hidden",
};

export function Orders() {
  return (
    <Suspense fallback={<OrdersAt search={null} setSearch={() => {}} />}>
      <OrdersHere />
    </Suspense>
  );
}

function OrdersHere() {
  const [search, setSearch] = useSearchText();
  return <OrdersAt search={search} setSearch={setSearch} />;
}

/** `search` is `null` while nobody knows the address. */
function OrdersAt({
  search,
  setSearch,
}: {
  search: string | null;
  setSearch: ReturnType<typeof useSearchText>[1];
}) {
  const go = useGo();
  const me = useMe();
  const { letters, rows } = useSettings();
  const views = useSavedViews({ storageKey: "order-views", defaults: orderViews });
  const asked = readOrders(search ?? "");
  const { page, sort, filters, search: text } = asked;
  const pageSize = new URLSearchParams(search ?? "").has("size") ? asked.pageSize : rows;
  const query = { search: text, filters, sort };
  const answer = useAnswer(
    search === null ? null : `orders:${writeOrders({ ...query, page })}:${pageSize}`,
    (signal) => findOrders({ ...query, page, pageSize }, signal),
    { keep: true },
  );
  const { data } = answer;
  const mayChange = me.may("orders:change");
  useEffect(endWalks, []);

  const table = useDataTable({
    mode: "server",
    rows: data?.rows ?? none,
    rowCount: data?.count,
    columns: orderColumns,
    getRowId: ({ id }) => id,
    selectionMode: mayChange ? "multiple" : "none",
    state: { ...asked, pageSize },
    onStateChange: (next, change) => {
      if (change === "selected" || change === "allMatching") return;
      setSearch(
        (last) => {
          const params = new URLSearchParams(writeOrders(next, last));
          // The size of the settings stands in no address, and another one always does.
          if (change === "pageSize") params.set("size", String(next.pageSize));
          return params.toString().replaceAll("%2C", ",");
        },
        // Back leads to the list as it was before, but not through each letter of a search.
        { push: change !== "search" },
      );
    },
  });

  const list = listOf(query);
  const first = data?.rows[0];
  const isPicked = table.state.allMatching || table.state.selected.length > 0;
  const targetOf = ({ ids, allMatching }: Pick<DataTableBulkSelection, "ids" | "allMatching">) =>
    (allMatching ? { query } : { ids }) satisfies OrderTarget;

  // From the top, on whichever page of it somebody stands.
  const work = () => go(orderHref(FIRST, list));
  /** What was refused, or not agreed to, leaves the orders picked. */
  async function change(...[work, options]: Parameters<typeof act>) {
    const done = await act(work, { ...options, again: () => void change(work, options) });
    if (done && isPicked) table.clearSelection();
  }
  const step = (target: OrderTarget) =>
    change(() => stepOrders(target), {
      left: (count) => `${numberText(count)} had no step to do`,
    });
  const hold = (target: OrderTarget, reason: HoldReason) =>
    change(() => holdOrders(target, reason), {
      left: (count) => `${numberText(count)} have left already, or are on hold for that`,
    });
  async function cancel(target: OrderTarget, count: number) {
    const { askToCancel } = await import("./ask-to-cancel");
    if (await askToCancel({ count })) await change(() => cancelOrders(target));
  }

  useHotkey(letters && mayChange ? "e" : null, () => {
    if (isPicked) {
      void step(targetOf({ ids: [...table.state.selected], allMatching: table.state.allMatching }));
      return;
    }
    const id = document.activeElement?.closest("tr")?.querySelector(`a[${OPENS}]`)?.textContent;
    if (id && data?.rows.some((row) => row.id === id)) void step({ ids: [id] });
  });
  useHotkey(letters && first ? "w" : null, work);

  const cell = (order: Order, column: string) => {
    switch (column) {
      case "id":
        return (
          <>
            <a
              href={orderHref(order.id, list)}
              {...{ [OPENS]: "" }}
              className="rounded-sm font-medium font-mono text-[0.94em] tabular-nums underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-ring focus-visible:outline-offset-2"
            >
              {order.id}
            </a>
            {/* As wide as a narrow phone leaves it beside the state and a total of four figures. */}
            <span className="block max-w-[min(10rem,100cqw-14.625rem)] truncate text-muted-foreground text-xs @lg/records:hidden">
              {order.customer}
            </span>
          </>
        );
      case "customer":
        return order.customer;
      case "state":
        return <OrderStatus order={order} />;
      case "due":
        return <DueText order={order} />;
      case "placed":
        return (
          <LocalTime
            value={order.placed}
            parts={{ day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }}
          />
        );
      case "pieces":
        return <span className="font-mono text-[0.94em]">{numberText(order.pieces)}</span>;
      case "total":
        return <Money cents={order.total} />;
    }
  };

  return (
    <>
      <PageTop
        line={false}
        title={pages.orders.title}
        about={
          <span className="tabular-nums" aria-live="polite">
            {data ? `${countText(data.count, "order")}, ${moneyText(data.sales)}` : "\u00a0"}
          </span>
        }
      >
        <Button size="sm" disabled={!first} onClick={work}>
          <Play /> Work through
        </Button>
      </PageTop>

      <div className={`${gutter} border-border border-b print:hidden`}>
        <DataTableViews
          table={table}
          locale={site.locale}
          size="sm"
          {...views}
          value={new URLSearchParams(search ?? "").get("view") ?? "all"}
          onValueChange={(view) =>
            setSearch((last) => {
              const params = new URLSearchParams(last);
              if (view === "all") params.delete("view");
              else params.set("view", view);
              return params.toString().replaceAll("%2C", ",");
            })
          }
        />
      </div>

      <DataTableToolbar size="sm" className={`${gutter} py-2`}>
        <DataTableSearch
          table={table}
          label="Search orders"
          placeholder="Number, customer"
          className="@xl/data-table-toolbar:max-w-52 @xl/data-table-toolbar:basis-40"
        />
        <LateFilters
          table={table}
          locale={site.locale}
          counts={data?.counts ?? "none"}
          className="w-auto flex-1 basis-40 @xl/data-table-toolbar:@max-4xl/data-table-toolbar:order-last @xl/data-table-toolbar:@max-4xl/data-table-toolbar:basis-full"
          loadOptions={{
            customer: async () =>
              (await findCustomers()).map(({ name }) => ({ value: name, label: name })),
          }}
        />
        <LateExport
          table={table}
          locale={site.locale}
          fileName="orders"
          formats={["csv", "copy"]}
          loadAll={async (state, { scope, signal }) => {
            const all = await allOrders(state, signal);
            const picked = new Set(state.selected);
            return scope === "selected" && !state.allMatching
              ? all.filter(({ id }) => picked.has(id))
              : all;
          }}
        />
      </DataTableToolbar>
      <LateActiveFilters
        table={table}
        locale={site.locale}
        size="sm"
        className={`${gutter} pb-2 empty:hidden`}
      />

      <RecordsTable
        table={table}
        label="Orders"
        nameOf={({ id }) => `order ${id}`}
        cell={cell}
        classes={classes}
        toneOf={(order) =>
          whenOf(order) === "late" ? "error" : order.state === "held" ? "warning" : "default"
        }
        answer={answer}
        letters={letters}
        empty={
          text || filters.length > 0 ? (
            <EmptyState live>
              <EmptyStateMedia>
                <SearchX />
              </EmptyStateMedia>
              <EmptyStateTitle>No order is like that</EmptyStateTitle>
              <EmptyStateDescription>
                {filters.length > 0 && filters.length < 2 && !text
                  ? "Nothing waits here just now."
                  : "Take a filter away, or search for something shorter."}
              </EmptyStateDescription>
              <EmptyStateActions>
                <Button size="sm" variant="outline" onClick={() => table.clearFilters()}>
                  Show all orders
                </Button>
              </EmptyStateActions>
            </EmptyState>
          ) : (
            <EmptyState>
              <EmptyStateMedia>
                <ListChecks />
              </EmptyStateMedia>
              <EmptyStateTitle>No order yet</EmptyStateTitle>
              <EmptyStateDescription>
                The first one stands here as soon as somebody orders.
              </EmptyStateDescription>
            </EmptyState>
          )
        }
      />

      {mayChange && (
        <OrdersBulk
          table={table}
          letters={letters}
          onStep={(selection) => step(targetOf(selection))}
          onHold={(selection, reason) => hold(targetOf(selection), reason)}
          onCancel={(selection) => cancel(targetOf(selection), selection.count ?? 0)}
        />
      )}

      {data && data.count > 0 && (
        <DataTablePagination
          table={table}
          locale={site.locale}
          size="sm"
          sticky
          pageSizes={[...pageSizes]}
          loading={answer.refetching}
          label="Pages of orders"
          className={`${gutter} mt-auto border-border border-t bg-background py-2 max-sm:[&_[data-slot=data-table-pagination-size]]:hidden`}
        />
      )}
    </>
  );
}
