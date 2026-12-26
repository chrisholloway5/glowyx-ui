import {
  type DataColumn,
  type DataTableState,
  type TableView,
  tableFromSearch,
  tableToSearch,
} from "glowyx-ui";
import type { ProductGroup, ProductRow } from "./types";

export type Stock = "out" | "low" | "enough";

export const stocks: Readonly<
  Record<Stock, { label: string; tone: "error" | "warning" | "default" }>
> = {
  out: { label: "None left", tone: "error" },
  low: { label: "Low", tone: "warning" },
  enough: { label: "Enough", tone: "default" },
};

export const stockOf = ({ stock, low }: Pick<ProductRow, "stock" | "low">): Stock =>
  stock === 0 ? "out" : stock <= low ? "low" : "enough";

export const productGroups: readonly ProductGroup[] = [
  "Brakes",
  "Chains",
  "Wheels",
  "Bearings",
  "Cables",
  "Tools",
];

/** What the list of products can be searched, filtered and sorted by. */
export const productColumns: readonly DataColumn<ProductRow>[] = [
  { id: "name", header: "Product", rowHeader: true, sortable: true, hideable: false },
  { id: "sku", header: "Number", sortable: true },
  {
    id: "group",
    header: "Group",
    sortable: true,
    searchable: false,
    filter: {
      kind: "choice",
      options: productGroups.map((value) => ({ value, label: value })),
    },
  },
  { id: "shelf", header: "Shelf", sortable: true, searchable: false },
  {
    id: "stock",
    header: "In stock",
    sortable: true,
    align: "end",
    searchable: false,
    filter: {
      kind: "choice",
      options: Object.entries(stocks).map(([value, { label }]) => ({ value, label })),
      value: stockOf,
    },
  },
  { id: "sold", header: "Sold in 30 days", sortable: true, align: "end", searchable: false },
  {
    id: "price",
    header: "Price",
    sortable: true,
    align: "end",
    searchable: false,
    value: ({ price }) => price / 100,
  },
  {
    id: "quantity",
    header: "In quantities",
    align: "end",
    searchable: false,
    value: ({ quantityPrices }) => quantityPrices.length,
  },
];

export const productDefaults = {
  sort: [{ column: "name", direction: "ascending" }],
  pageSize: "all",
} satisfies Partial<DataTableState>;

const is = (field: string, ...value: string[]) => ({ id: field, field, operator: "is", value });

export const productViews: readonly TableView[] = [
  { id: "all", name: "All", state: { filters: [] } },
  {
    id: "low",
    name: "To order again",
    state: { filters: [is("stock", "out", "low")] },
  },
];

const options = { columns: productColumns, defaults: productDefaults };

/** What a query of the products page asks for, and the query for a state of its table. */
export const readProducts = (search: string) => tableFromSearch(search, options);
export const writeProducts = (state: Parameters<typeof tableToSearch>[0], search = "") =>
  tableToSearch(state, { ...options, search });

/** For how many days the stock lasts, as they sell now. `null` for one that doesn't sell. */
export const lastsFor = ({ stock, sold }: Pick<ProductRow, "stock" | "sold">) =>
  sold === 0 ? null : Math.floor((stock * 30) / sold);
