import { compareDates, type DataColumn, type DataTableState, type TableView } from "glowyx-ui";
import { today } from "./days";
import type { Day, HoldReason, Order, OrderState } from "./types";

/** What each state is called, what is due then, and how it looks. A colour means: somebody has to do something. */
export const states: Readonly<
  Record<
    OrderState,
    {
      label: string;
      tone: "default" | "info" | "warning";
      /** The step that comes next: what it is called, where it leads, and what is said once it is done. */
      step?: { label: string; to: OrderState; done: string };
    }
  >
> = {
  held: {
    label: "On hold",
    tone: "warning",
    step: { label: "Release", to: "new", done: "released" },
  },
  new: {
    label: "To pack",
    tone: "info",
    step: { label: "Mark packed", to: "packed", done: "packed" },
  },
  packed: {
    label: "To send",
    tone: "info",
    step: { label: "Mark sent", to: "sent", done: "sent" },
  },
  sent: {
    label: "On its way",
    tone: "default",
    step: { label: "Mark delivered", to: "delivered", done: "marked as delivered" },
  },
  delivered: { label: "Delivered", tone: "default" },
  returned: { label: "Sent back", tone: "default" },
  cancelled: { label: "Cancelled", tone: "default" },
};

export const holdReasons: Readonly<Record<HoldReason, string>> = {
  address: "The address isn't complete",
  payment: "The payment is missing",
  stock: "A part is out of stock",
  asked: "The customer asked to wait",
};

/** Whether it still stands in the house, so that its day counts. */
export const isHere = ({ state }: Pick<Order, "state">) =>
  state === "held" || state === "new" || state === "packed";

export type When = "late" | "today" | "later" | "left";

/** How an order stands to the day by which it has to leave. */
export function whenOf(order: Pick<Order, "state" | "due">, now: Day = today()): When {
  if (!isHere(order)) return "left";
  const days = compareDates(order.due, now);
  return days < 0 ? "late" : days === 0 ? "today" : "later";
}

const whens: Readonly<Record<When, string>> = {
  late: "Late",
  today: "Leaves today",
  later: "Leaves later",
  left: "Not here any more",
};

const optionsOf = (names: Readonly<Record<string, string>>) =>
  Object.entries(names).map(([value, label]) => ({ value, label }));

/**
 * What a list of orders can be searched, filtered and sorted by. The table draws from it, the address is
 * written with it, and the pretend server looks things up with it. Yours gets the same state.
 */
export const orderColumns: readonly DataColumn<Order>[] = [
  { id: "id", header: "Order", rowHeader: true, sortable: true, hideable: false },
  {
    id: "customer",
    header: "Customer",
    sortable: true,
    filter: "choice",
  },
  {
    id: "state",
    header: "State",
    value: ({ state }) => states[state].label,
    filter: {
      kind: "choice",
      options: Object.entries(states).map(([value, { label }]) => ({ value, label })),
      value: ({ state }) => state,
    },
    searchable: false,
  },
  {
    id: "due",
    header: "Has to leave",
    sortable: true,
    value: ({ due }) => due,
    filter: { kind: "choice", options: optionsOf(whens), value: (order) => whenOf(order) },
    searchable: false,
  },
  {
    id: "placed",
    header: "Came in",
    sortable: true,
    value: ({ placed }) => new Date(placed),
    filter: "date",
    searchable: false,
  },
  { id: "pieces", header: "Pieces", sortable: true, align: "end", searchable: false },
  {
    id: "total",
    header: "Total",
    sortable: true,
    align: "end",
    searchable: false,
    value: ({ total }) => total / 100,
    filter: "number",
  },
];

/** What a list of orders begins with. It never stands in the address. */
export const orderDefaults = {
  sort: [{ column: "id", direction: "descending" }],
  pageSize: 50,
} satisfies Partial<DataTableState>;

export const pageSizes = [25, 50, 100] as const;

const is = (field: string, ...value: string[]) => ({ id: field, field, operator: "is", value });
const byDay = [{ column: "due", direction: "ascending" }] as const;

/** The views that everybody begins with. What people save themselves stands beside them. */
export const orderViews: readonly TableView[] = [
  { id: "all", name: "All", state: { filters: [], sort: orderDefaults.sort } },
  { id: "late", name: "Late", state: { filters: [is("due", "late")], sort: byDay } },
  { id: "pack", name: "To pack", state: { filters: [is("state", "new")], sort: byDay } },
  { id: "send", name: "To send", state: { filters: [is("state", "packed")], sort: byDay } },
  { id: "held", name: "On hold", state: { filters: [is("state", "held")], sort: byDay } },
];

/** What stands under the name of a view on the first page. */
export const viewNotes: Readonly<Record<string, string>> = {
  late: "Should have left before today",
  pack: "Paid and complete, not packed yet",
  send: "Packed, waiting for the carrier",
  held: "Something is missing: ask the customer",
};
