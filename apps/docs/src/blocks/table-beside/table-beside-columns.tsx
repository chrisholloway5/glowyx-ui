import { type DataColumn, DateCell, NumberCell, StatusCell } from "glowyx-ui";
import type { labels, State, states, Tool } from "./table-beside-data";

export interface ColumnOptions {
  labels: typeof labels;
  states: typeof states;
  groups: readonly string[];
  /** The ids of columns that whoever is signed in may not see. */
  withheld: readonly string[];
  locale: string;
  currency: string;
}

/** The columns of the list. A withheld one is in no filter and no address either, nor in the panel. */
export function columnsOf(options: ColumnOptions): DataColumn<Tool>[] {
  const { labels: words, states, groups, withheld, locale, currency } = options;
  const stateIds = Object.keys(states) as State[];
  const columns: DataColumn<Tool>[] = [
    {
      id: "name",
      header: words.name,
      rowHeader: true,
      sortable: true,
      // The number is found here too, as it stands below the name.
      value: ({ name, id }) => `${name} ${id}`,
      minWidth: 160,
      cell: ({ name, id }) => (
        <span className="block min-w-0 whitespace-normal py-0.5">
          <span className="wrap-anywhere line-clamp-2 leading-5">{name}</span>
          <span className="block font-mono font-normal text-muted-foreground text-xs/5">{id}</span>
        </span>
      ),
    },
    {
      id: "state",
      header: words.state,
      sortable: (a, b) => stateIds.indexOf(a.state) - stateIds.indexOf(b.state),
      searchable: false,
      filter: {
        kind: "choice",
        options: stateIds.map((value) => ({ value, label: states[value].label })),
      },
      minWidth: 112,
      cell: ({ state }) => <StatusCell tone={states[state].tone}>{states[state].label}</StatusCell>,
    },
    {
      id: "back",
      header: words.back,
      sortable: true,
      minWidth: 116,
      cell: ({ back }) => <DateCell value={back} locale={locale} emptyLabel={words.nothing} />,
    },
    { id: "place", header: words.place, sortable: true, minWidth: 88 },
    {
      id: "group",
      header: words.group,
      sortable: true,
      searchable: false,
      filter: { kind: "choice", options: groups.map((value) => ({ value, label: value })) },
      minWidth: 96,
    },
    {
      id: "rate",
      header: words.rate,
      align: "end",
      sortable: true,
      searchable: false,
      minWidth: 112,
      cell: ({ rate }) => (
        <NumberCell value={rate} format={{ style: "currency", currency }} locale={locale} />
      ),
    },
  ];
  return columns.filter(({ id }) => !withheld.includes(id));
}

/** From how much room on, in rem, a column stands in the list. The panel beside it takes some away. */
const from: Readonly<Record<string, number>> = { back: 34, place: 42, rate: 50, group: 58 };

/** What is left out in so much room: a list to choose from needs no line that has to be scrolled sideways. */
export const hiddenIn = (room: number) => Object.keys(from).filter((id) => room < (from[id] ?? 0));
