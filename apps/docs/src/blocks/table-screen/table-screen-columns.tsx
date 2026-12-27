import { type DataColumn, DateCell, NumberCell, StatusCell, TextCell } from "glowyx-ui";
import type { Delivery, labels, State, states } from "./table-screen-data";

export interface ColumnOptions {
  labels: typeof labels;
  states: typeof states;
  depots: readonly string[];
  /** The ids of columns that whoever is signed in may not see. */
  withheld: readonly string[];
  locale: string;
  currency: string;
}

/**
 * The columns of the list. A withheld one is left out here, and with it from all that knows the columns:
 * the menu, the filters, the sorting, the address, the cards and the file. Your server leaves it out too.
 */
export function columnsOf(options: ColumnOptions): DataColumn<Delivery>[] {
  const { labels: words, states, depots, withheld, locale, currency } = options;
  const stateIds = Object.keys(states) as State[];
  const atEdge = (at: number) => {
    const state = stateIds.at(at);
    return state ? words.stateFirst(states[state].label) : "";
  };
  const columns: DataColumn<Delivery>[] = [
    {
      id: "id",
      header: words.id,
      rowHeader: true,
      sortable: true,
      sortLabels: { ascending: words.lowest, descending: words.highest },
      hideable: false,
      minWidth: 112,
      cell: ({ id }) => <span className="font-mono text-[0.9375em] tabular-nums">{id}</span>,
    },
    {
      id: "customer",
      header: words.customer,
      sortable: true,
      minWidth: 180,
      maxWidth: 260,
      cell: ({ customer }) => <TextCell>{customer}</TextCell>,
    },
    { id: "place", header: words.place, sortable: true, minWidth: 128 },
    {
      id: "state",
      header: words.state,
      // As the work goes on, and not by the alphabet.
      sortable: (a, b) => stateIds.indexOf(a.state) - stateIds.indexOf(b.state),
      sortLabels: { ascending: atEdge(0), descending: atEdge(-1) },
      searchable: false,
      filter: {
        kind: "choice",
        options: stateIds.map((value) => ({ value, label: states[value].label })),
      },
      minWidth: 128,
      cell: ({ state, late }) => (
        <span className="flex flex-wrap items-center gap-x-2">
          <StatusCell tone={states[state].tone}>{states[state].label}</StatusCell>
          {late && <span className="font-semibold text-xs">{words.late}</span>}
        </span>
      ),
    },
    {
      id: "day",
      header: words.day,
      value: ({ day }) => day,
      sortable: true,
      sortLabels: { ascending: words.oldest, descending: words.newest },
      filter: { kind: "date" },
      minWidth: 120,
      cell: ({ day }) => <DateCell value={day} locale={locale} />,
    },
    {
      id: "depot",
      header: words.depot,
      sortable: true,
      searchable: false,
      filter: { kind: "choice", options: depots.map((value) => ({ value, label: value })) },
      minWidth: 120,
    },
    {
      id: "driver",
      header: words.driver,
      sortable: true,
      minWidth: 136,
      cell: ({ driver }) => <TextCell emptyLabel={words.noDriver}>{driver}</TextCell>,
    },
    {
      id: "weight",
      header: words.weight,
      align: "end",
      sortable: true,
      searchable: false,
      sortLabels: { ascending: words.lightest, descending: words.heaviest },
      filter: { kind: "number" },
      minWidth: 104,
      cell: ({ weight }) => (
        <NumberCell value={weight} unit="kilogram" locale={locale} emptyLabel={words.noWeight} />
      ),
    },
    {
      id: "worth",
      header: words.worth,
      align: "end",
      sortable: true,
      searchable: false,
      sortLabels: { ascending: words.lowest, descending: words.highest },
      minWidth: 112,
      cell: ({ worth }) => (
        <NumberCell value={worth} format={{ style: "currency", currency }} locale={locale} />
      ),
    },
    {
      id: "late",
      header: words.late,
      searchable: false,
      filter: { kind: "boolean" },
      minWidth: 80,
      cell: ({ late }) => (late ? words.table.yes : words.table.no),
    },
  ];
  return columns.filter(({ id }) => !withheld.includes(id));
}

/** Where they stand in a card, on a phone. What isn't named here or is hidden stands below. */
export const cardColumns = { title: "id", subtitle: "customer", meta: ["state"] } as const;
/** Not shown until somebody asks for them in the menu of the columns. */
export const hiddenAtFirst: readonly string[] = ["depot", "worth", "late"];
