"use client";

import {
  Button,
  DataTableSearch,
  DataTableToolbar,
  DataTableViews,
  EmptyState,
  EmptyStateActions,
  EmptyStateDescription,
  EmptyStateMedia,
  EmptyStateTitle,
  InlineEdit,
  useDataTable,
  useSavedViews,
} from "glowyx-ui";
import { PackageSearch, Plus } from "lucide-react";
import { Suspense } from "react";
import { pages, site } from "@/content/site";
import { act } from "@/lib/act";
import {
  lastsFor,
  productColumns,
  productViews,
  readProducts,
  stockOf,
  stocks,
  writeProducts,
} from "@/lib/products";
import { findProducts, setStock } from "@/lib/server";
import type { ProductRow } from "@/lib/types";
import { useAnswer } from "@/lib/use-answer";
import { useMe } from "@/lib/use-me";
import { useSearchText } from "@/lib/use-search-text";
import { useSettings } from "@/lib/use-settings";
import { LateActiveFilters, LateExport, LateFilters } from "./late-tools";
import { LinkButton } from "./link-button";
import { Money, moneyText, numberText } from "./money";
import { gutter, PageTop } from "./page-top";
import { RecordsTable } from "./records-table";

const none: ProductRow[] = [];
/** On a phone, a row has its name with the number below, its stock and its price. */
const classes = {
  sku: "@max-lg/records:hidden",
  group: "@max-4xl/records:hidden",
  shelf: "@max-2xl/records:hidden",
  sold: "@max-2xl/records:hidden",
  quantity: "@max-5xl/records:hidden",
};

export function Products() {
  return (
    <Suspense fallback={<ProductsAt search={null} setSearch={() => {}} />}>
      <ProductsHere />
    </Suspense>
  );
}

function ProductsHere() {
  const [search, setSearch] = useSearchText();
  return <ProductsAt search={search} setSearch={setSearch} />;
}

function ProductsAt({
  search,
  setSearch,
}: {
  search: string | null;
  setSearch: ReturnType<typeof useSearchText>[1];
}) {
  const me = useMe();
  const { letters } = useSettings();
  const mayChange = me.may("products:change");
  const views = useSavedViews({ storageKey: "product-views", defaults: productViews });
  const asked = readProducts(search ?? "");
  const query = { search: asked.search, filters: asked.filters, sort: asked.sort };
  const answer = useAnswer(
    search === null ? null : `products:${writeProducts(query)}`,
    (signal) => findProducts(query, signal),
    { keep: true },
  );
  const { data } = answer;
  const table = useDataTable({
    mode: "server",
    rows: data?.rows ?? none,
    rowCount: data?.rows.length,
    columns: productColumns,
    getRowId: ({ sku }) => sku,
    selectionMode: "none",
    state: asked,
    onStateChange: (next, change) =>
      // Back leads to the list as it was before, but not through each letter of a search.
      setSearch((last) => writeProducts(next, last), { push: change !== "search" }),
  });

  async function count(product: ProductRow, text: string) {
    const done = await act(() => setStock(product.sku, Number(text)));
    if (!done) throw new Error("It wasn't saved.");
  }

  const cell = (product: ProductRow, column: string) => {
    switch (column) {
      case "name":
        return (
          <span className="whitespace-normal font-medium">
            {product.name}
            <span className="block font-mono font-normal text-muted-foreground text-xs @lg/records:hidden">
              {product.sku}
            </span>
          </span>
        );
      case "sku":
        return <span className="font-mono text-[0.94em]">{product.sku}</span>;
      case "group":
        return product.group;
      case "shelf":
        return <span className="font-mono text-[0.94em]">{product.shelf}</span>;
      case "stock": {
        const stock = stockOf(product);
        const lasts = lastsFor(product);
        return (
          <span className="flex items-center justify-end gap-3">
            {stock !== "enough" && (
              <span
                className={`text-xs @max-lg/records:hidden ${stock === "out" ? "text-destructive" : "text-muted-foreground"}`}
              >
                {stock === "out"
                  ? stocks.out.label
                  : `${stocks.low.label}${lasts === null ? "" : `, for ${lasts} days`}`}
              </span>
            )}
            <InlineEdit
              label={`stock of ${product.name}`}
              size="sm"
              value={String(product.stock)}
              readOnly={!mayChange}
              validate={(text) =>
                /^\d{1,5}$/.test(text.trim()) ? null : "A whole number, such as 24"
              }
              onSave={(text) => count(product, text)}
              // Its pencil stands in the gap, so that the figures end under their heading.
              className="w-17 text-end font-mono @2xl/records:-me-8 [&_[data-slot=inline-edit-preview]]:ms-auto"
            />
          </span>
        );
      }
      case "sold":
        return <span className="font-mono text-[0.94em]">{numberText(product.sold)}</span>;
      case "quantity":
        return product.quantityPrices.length > 0 ? (
          <span className="text-muted-foreground text-xs">
            {product.quantityPrices
              .map(({ from, price }) => `from ${from} ${moneyText(price)}`)
              .join(", ")}
          </span>
        ) : null;
      case "price":
        return <Money cents={product.price} />;
    }
  };

  return (
    <>
      <PageTop
        line={false}
        title={pages.products.title}
        about={
          <span aria-live="polite">
            {data ? `${numberText(data.rows.length)} products` : "\u00a0"}
          </span>
        }
      >
        {mayChange && (
          <LinkButton size="sm" href={pages.newProduct.href}>
            <Plus /> New product
          </LinkButton>
        )}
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
              return params.toString();
            })
          }
        />
      </div>
      <DataTableToolbar size="sm" className={`${gutter} py-2`}>
        <DataTableSearch
          table={table}
          label="Search products"
          placeholder="Name, number"
          className="@xl/data-table-toolbar:max-w-52 @xl/data-table-toolbar:basis-40"
        />
        <LateFilters
          table={table}
          locale={site.locale}
          counts={data?.counts ?? "none"}
          className="w-auto flex-1 basis-40"
        />
        <LateExport
          table={table}
          locale={site.locale}
          fileName="products"
          formats={["csv", "copy"]}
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
        label="Products"
        nameOf={({ name }) => name}
        cell={cell}
        classes={classes}
        toneOf={(product) => (stockOf(product) === "out" ? "error" : "default")}
        answer={answer}
        letters={letters}
        start="[data-slot=inline-edit-trigger]"
        empty={
          query.search || query.filters.length > 0 ? (
            <EmptyState live>
              <EmptyStateMedia>
                <PackageSearch />
              </EmptyStateMedia>
              <EmptyStateTitle>No product is like that</EmptyStateTitle>
              <EmptyStateDescription>
                Take a filter away, or search for something shorter.
              </EmptyStateDescription>
              <EmptyStateActions>
                <Button size="sm" variant="outline" onClick={() => table.clearFilters()}>
                  Show all products
                </Button>
              </EmptyStateActions>
            </EmptyState>
          ) : (
            <EmptyState>
              <EmptyStateMedia>
                <PackageSearch />
              </EmptyStateMedia>
              <EmptyStateTitle>No product yet</EmptyStateTitle>
              <EmptyStateDescription>
                Add the first one, and it can be ordered.
              </EmptyStateDescription>
              {mayChange && (
                <EmptyStateActions>
                  <LinkButton size="sm" href={pages.newProduct.href}>
                    New product
                  </LinkButton>
                </EmptyStateActions>
              )}
            </EmptyState>
          )
        }
      />
    </>
  );
}
