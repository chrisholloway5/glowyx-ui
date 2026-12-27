import {
  type AddressField,
  type AddressSearch,
  type DataColumn,
  type DataTableState,
  tableFromSearch,
  tableToSearch,
  useAddressState,
} from "glowyx-ui";
import { useMemo, useRef } from "react";

/** One name of the address, with its texts as they stand there. */
const raw: AddressField<readonly string[]> = {
  defaultValue: [],
  read: (texts) => texts,
  write: (texts) => texts,
};
const names = ["q", "filters", "sort", "page"];
/** The name under which the open record stands there. */
const OPEN = "open";

export interface ListAddressOptions<Row> {
  columns: readonly DataColumn<Row>[];
  /** What the list begins with. It never stands in the address. */
  defaults: Partial<DataTableState>;
  /** Stands before each name, where another list has its own on the same page. */
  prefix?: string | undefined;
  /** The query as your server has it. */
  initial?: AddressSearch | undefined;
  /** Writes the address in place of `window.history`, for a router. */
  navigate?: ((search: string, history: "replace" | "push") => void) | undefined;
}

/** The search, the filters, the sorting, the page and the open record as the address has them. */
export function useListAddress<Row>(options: ListAddressOptions<Row>) {
  const { columns, defaults, prefix = "", initial, navigate } = options;
  const fields = useMemo(() => {
    const filters = columns.flatMap(({ id, filter }) => (filter ? [id, `-${id}`] : []));
    return Object.fromEntries([...names, OPEN, ...filters].map((name) => [name, raw]));
  }, [columns]);
  const rules = useMemo(() => ({ columns, defaults }), [columns, defaults]);
  const [texts, setTexts] = useAddressState(fields, { prefix, initial, navigate });

  const state = useMemo(() => {
    const pairs = Object.entries(texts).flatMap(([name, all]) =>
      all.map((text: string) => [name, text]),
    );
    return tableFromSearch(new URLSearchParams(pairs), rules);
  }, [texts, rules]);
  const open = texts[OPEN]?.[0] || null;

  /** The list from which the record was opened, while that is the entry before this one. */
  const before = useRef<string | null>(null);

  return {
    state,
    open,
    setState(next: Partial<DataTableState>, history: "replace" | "push") {
      const params = new URLSearchParams(tableToSearch(next, rules));
      const change = Object.keys(fields).filter((name) => name !== OPEN);
      if (history === "push") before.current = null;
      setTexts(Object.fromEntries(change.map((name) => [name, params.getAll(name)])), { history });
    },
    /**
     * Opening adds an entry, so that Back closes the record. Going on to another one doesn't, or Back would walk
     * through them all. Closing goes back where that leads to the same list.
     */
    setOpen(id: string | null) {
      const list = tableToSearch(state, rules);
      if (id !== null) {
        if (open === null) before.current = list;
        setTexts({ [OPEN]: [id] }, { history: open === null ? "push" : "replace" });
      } else if (before.current === list && !navigate) {
        before.current = null;
        window.history.back();
      } else setTexts({ [OPEN]: [] });
    },
    /** Somebody went back and then stayed: the record is in the address again. */
    keepOpen: (id: string) => setTexts({ [OPEN]: [id] }, { history: "push" }),
    /** The address of a record in this list, to open it in a tab of its own or to send it on. */
    hrefOf(id: string) {
      const params = new URLSearchParams(
        tableToSearch(state, { ...rules, prefix, search: initial }),
      );
      params.set(prefix + OPEN, id);
      return `?${params}`;
    },
  };
}
