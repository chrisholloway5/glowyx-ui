/** What the panel shows. The pretend server gives these, and yours has to give the same. */

/** A day as "2026-12-24". */
export type Day = string;

/** On hold, new, packed, sent, or out of the way. */
export type OrderState =
  "held" | "new" | "packed" | "sent" | "delivered" | "returned" | "cancelled";

export type HoldReason = "address" | "payment" | "stock" | "asked";

export interface OrderLine {
  sku: string;
  name: string;
  quantity: number;
  /** For one piece, in cents. */
  price: number;
}

export interface Order {
  /** Its number, as everybody calls it: "58213". */
  id: string;
  customerId: string;
  customer: string;
  town: string;
  /** When it came in, in milliseconds. */
  placed: number;
  /** The day by which it has to leave. */
  due: Day;
  /** The day it left. */
  left: Day | null;
  state: OrderState;
  hold: HoldReason | null;
  /** Pieces, not lines. */
  pieces: number;
  /** In cents, delivery included. */
  total: number;
  delivery: number;
  lines: readonly OrderLine[];
  address: string;
  note: string;
}

export interface Customer {
  id: string;
  name: string;
  kind: "Workshop" | "Shop" | "Hire" | "Club";
  town: string;
  address: string;
  contact: string;
  email: string;
  phone: string;
  since: Day;
  note: string;
}

/** A customer in the list, with what it has ordered. */
export interface CustomerRow extends Customer {
  orders: number;
  sales: number;
  lastOrder: number | null;
}

export type ProductGroup = "Brakes" | "Chains" | "Wheels" | "Bearings" | "Cables" | "Tools";

/** A lower price for one piece from so many pieces on, in cents. */
export interface QuantityPrice {
  from: number;
  price: number;
}

export interface Product {
  sku: string;
  name: string;
  group: ProductGroup;
  /** In cents. */
  price: number;
  quantityPrices: readonly QuantityPrice[];
  /** What is on the shelf, and from how many on it is ordered again. */
  stock: number;
  low: number;
  shelf: string;
}

/** A product in the list, with how many left in thirty days. */
export interface ProductRow extends Product {
  sold: number;
}

export interface Settings {
  /** Whether the next order opens by itself once a step is done. */
  goOn: boolean;
  /** Whether single letters are shortcuts. */
  letters: boolean;
  /** How many rows a list begins with. */
  rows: 25 | 50 | 100;
  /** From how many on a new product counts as low, to begin with. */
  low: number;
}

export type Role = "owner" | "packing" | "reader";

export interface Person {
  name: string;
  email: string;
  role: Role;
}

/** Something that somebody has changed. */
export interface Change {
  id: string;
  at: number;
  by: string;
  /** "packed", "changed the stock of". */
  did: string;
  /** What it was done to. */
  to: { label: string; href?: string | undefined };
  /** How many records it touched. */
  count: number;
  /** The fields, for a change of one record. */
  fields: readonly { field: string; from: string; to: string }[];
  undone: boolean;
  /** Whether it can be taken back from here. */
  canUndo: boolean;
}

/** What two times are compared by. */
export interface Figures {
  orders: number;
  /** In cents. */
  sales: number;
  pieces: number;
  /** In cents. `null` without an order. */
  average: number | null;
  /** The share of the sent orders that left by the day they had to. `null` while none has. */
  onTime: number | null;
}
