import {
  type AddressField,
  type AddressSearch,
  type DataColumn,
  type DataTableState,
  tableFromSearch,
  tableToSearch,
  useAddressState,
} from "glowyx-ui";
import { useMemo } from "react";

/** One name of the address, with its texts as they stand there. */
const raw: AddressField<readonly string[]> = {
  defaultValue: [],
  read: (texts) => texts,
  write: (texts) => texts,
};
const names = ["q", "filters", "sort", "page", "size", "hidden", "order", "pin-start", "pin-end"];

export interface ListAddressOptions<Row> {
  columns: readonly DataColumn<Row>[];
  /** What the list begins with. It never stands in the address. */
  defaults: Partial<DataTableState>;
  pageSizes: readonly number[];
  /** Stands before each name, where another list has its own on the same page. */
  prefix?: string | undefined;
  /** The query as your server has it. */
  initial?: AddressSearch | undefined;
  /** Writes the address in place of `window.history`, for a router. */
  navigate?: ((search: string, history: "replace" | "push") => void) | undefined;
}

/**
 * The search, the filters, the sorting, the page, the columns and the view as the address has them. What is
 * typed there by hand and makes no sense is dropped, and so is a column that nobody here may see.
 */
export function useListAddress<Row>(options: ListAddressOptions<Row>) {
  const { columns, defaults, pageSizes, prefix, initial, navigate } = options;
  const fields = useMemo(() => {
    const filters = columns.flatMap(({ id, filter }) => (filter ? [id, `-${id}`] : []));
    return Object.fromEntries([...names, "view", ...filters].map((name) => [name, raw]));
  }, [columns]);
  const rules = useMemo(() => ({ columns, defaults, pageSizes }), [columns, defaults, pageSizes]);
  const [texts, setTexts] = useAddressState(fields, { prefix, initial, navigate });

  const state = useMemo(() => {
    const pairs = Object.entries(texts).flatMap(([name, all]) =>
      all.map((text: string) => [name, text]),
    );
    return tableFromSearch(new URLSearchParams(pairs), rules);
  }, [texts, rules]);

  function setState(next: Partial<DataTableState>, history: "replace" | "push") {
    const params = new URLSearchParams(tableToSearch(next, rules));
    const isView = (name: string) => name === "view";
    const change = Object.keys(fields).filter((name) => !isView(name));
    setTexts(Object.fromEntries(change.map((name) => [name, params.getAll(name)])), { history });
  }
  const setView = (view: string | undefined) => setTexts({ view: view ? [view] : [] });

  return { state, setState, view: texts.view?.[0], setView };
}
