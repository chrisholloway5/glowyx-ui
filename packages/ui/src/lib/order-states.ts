import { type DateParts, formatDate } from "./date-format.js";
import { isPlainDate, type PlainDate } from "./date-utils.js";
import type { Status } from "./status-styles.js";
import { epochOf, type InstantLike, type TimeZoneId, toWallTime } from "./time-zone.js";

/*
 * What a shop's order is called in words, and what its customer can do with it. Data and pure
 * functions: a server says the same as a browser. "Now" and the shop's time zone are arguments, and
 * every date until which something is possible comes from your order: none is made up here.
 */

export type OrderStatusCode =
  | "placed"
  | "awaiting-payment"
  | "preparing"
  | "partly-shipped"
  | "shipped"
  | "out-for-delivery"
  | "delivered"
  | "delivery-failed"
  | "ready-for-pickup"
  | "cancel-requested"
  | "cancelled"
  | "returned"
  | "refunded";

/** The states that one parcel can have. */
export type ShipmentStatusCode = Extract<
  OrderStatusCode,
  | "preparing"
  | "shipped"
  | "out-for-delivery"
  | "delivered"
  | "delivery-failed"
  | "ready-for-pickup"
>;

export type ReturnStatusCode =
  "requested" | "label-ready" | "sent" | "received" | "checked" | "refunded" | "refused";

export type OrderActionId =
  | "pay"
  | "track"
  | "cancel"
  | "change-address"
  | "return"
  | "withdraw"
  | "invoice"
  | "again"
  | "review"
  | "help";

/** A code of ours, or one of your shop system's that isn't known here. */
type Code<Known extends string> = Known | (string & {});

export interface OrderStateText {
  label: string;
  /** For Status, Tag, Badge or Alert. The label says the same in words. */
  tone: Status;
}

export interface OrderStatusText extends OrderStateText {
  /** What the label leaves out when an order comes in several parcels: "2 of 3 parcels delivered". */
  detail?: string | undefined;
}

/** A step for Delivery Tracker. */
export interface OrderStep {
  id: string;
  label: string;
  status?: "failed" | undefined;
}

export interface OrderProgress extends OrderStateText {
  /** For the `steps` of Delivery Tracker. Empty for a state that isn't known. */
  steps: OrderStep[];
  /** For its `current`: the step it is at, or `null` when all of them are done. */
  current: string | null;
}

/** Why something can't be done. A date in them is written already: "November 3". */
export interface OrderReasons {
  payEnded: (date: string) => string;
  notSent: string;
  alreadySent: string;
  cancelAsked: string;
  cancelEnded: (date: string) => string;
  changeEnded: (date: string) => string;
  cancelled: string;
  notArrived: string;
  /** `days` is `returnDays`, when it was given. */
  returnEnded: (date: string, days: number | undefined) => string;
  sentBack: string;
  refunded: string;
  notReturnable: string;
  withdrawEnded: (date: string) => string;
  notPaid: string;
  noInvoice: string;
}

/** All words, for another language or another voice. One object does for every function here. */
export interface OrderLabels {
  order?: { readonly [Status in OrderStatusCode]?: string | undefined } | undefined;
  /** For one parcel. Those you leave out are called as for an order. */
  shipment?: { readonly [Status in ShipmentStatusCode]?: string | undefined } | undefined;
  /** The last step of a parcel that somebody collects. Default "Collected". */
  collected?: string | undefined;
  returns?: { readonly [Status in ReturnStatusCode]?: string | undefined } | undefined;
  /** Default "2 of 3 parcels delivered". `state` is what the first number counts. */
  parcels?: ((count: number, of: number, state: ParcelCount) => string) | undefined;
  /** For an empty state. Default "Unknown". */
  unknown?: string | undefined;
  actions?: { readonly [Id in OrderActionId]?: string | undefined } | undefined;
  reasons?: { readonly [Name in keyof OrderReasons]?: OrderReasons[Name] | undefined } | undefined;
}

export type ParcelCount = "sent" | "delivered" | "ready-for-pickup" | "delivery-failed";

type Named<Known extends string> = Record<Known, readonly [label: string, tone: Status]>;

const orders: Named<OrderStatusCode> = {
  placed: ["Order received", "info"],
  "awaiting-payment": ["Waiting for payment", "warning"],
  preparing: ["Being prepared", "info"],
  "partly-shipped": ["Partly sent", "info"],
  shipped: ["On its way", "info"],
  "out-for-delivery": ["Out for delivery", "info"],
  delivered: ["Delivered", "success"],
  "delivery-failed": ["Delivery failed", "error"],
  "ready-for-pickup": ["Ready to collect", "success"],
  "cancel-requested": ["Cancellation requested", "warning"],
  cancelled: ["Cancelled", "default"],
  returned: ["Returned", "default"],
  refunded: ["Refunded", "success"],
};

const returns: Named<ReturnStatusCode> = {
  requested: ["Return requested", "info"],
  "label-ready": ["Return label ready", "info"],
  sent: ["On its way back", "info"],
  received: ["Arrived at the shop", "info"],
  checked: ["Checked", "info"],
  refunded: ["Refunded", "success"],
  refused: ["Return refused", "error"],
};

const parcelWords: Record<ParcelCount, string> = {
  sent: "sent",
  delivered: "delivered",
  "ready-for-pickup": "ready to collect",
  "delivery-failed": "couldn't be delivered",
};

const actionWords: Record<OrderActionId, string> = {
  pay: "Pay now",
  track: "Track",
  cancel: "Cancel order",
  "change-address": "Change address",
  return: "Return items",
  withdraw: "Withdraw from the contract",
  invoice: "Invoice",
  again: "Buy again",
  review: "Write a review",
  help: "Get help",
};

const reasonWords: OrderReasons = {
  payEnded: (date) => `The time to pay ended on ${date}.`,
  notSent: "Nothing has been sent yet.",
  alreadySent: "It has been sent already.",
  cancelAsked: "You have asked to cancel this order.",
  cancelEnded: (date) => `Cancelling was possible until ${date}.`,
  changeEnded: (date) => `Changing the address was possible until ${date}.`,
  cancelled: "This order is cancelled.",
  notArrived: "Possible once it has arrived.",
  returnEnded: (date, days) =>
    days === undefined
      ? `Sending back was possible until ${date}.`
      : `The ${days} days ended on ${date}.`,
  sentBack: "It has been sent back already.",
  refunded: "It has been refunded already.",
  notReturnable: "These items can't be sent back.",
  withdrawEnded: (date) => `The time to withdraw ended on ${date}.`,
  notPaid: "It comes once the payment is here.",
  noInvoice: "It isn't ready yet.",
};

/** "ON_HOLD" of a database as words: "On hold". What is written as words already stays as it is. */
function wordsOf(code: string): string {
  const text = code.replace(/[_-]+/g, " ").trim();
  if (text !== text.toUpperCase() && text !== text.toLowerCase()) return text;
  return text.charAt(0).toUpperCase() + text.slice(1).toLowerCase();
}

function textOf<Known extends string>(
  named: Partial<Named<Known>>,
  code: Code<Known>,
  own: { readonly [Name in Known]?: string | undefined } | undefined,
  labels: OrderLabels,
): OrderStateText {
  // Not `named[code]` alone: a code such as "constructor" would find something there.
  const [label, tone] = (Object.hasOwn(named, code ?? "") && named[code as Known]) || [];
  const mine = own && Object.hasOwn(own, code ?? "") ? own[code as Known] : undefined;
  return {
    label: mine ?? label ?? (wordsOf(String(code ?? "")) || (labels.unknown ?? "Unknown")),
    tone: tone ?? "default",
  };
}

export interface StatedShipment {
  status: Code<ShipmentStatusCode>;
}

const waiting = new Set<string>(["placed", "awaiting-payment", "preparing"]);
const closed = new Set<string>(["cancelled", "returned", "refunded"]);
const moving = new Set<string>([
  "partly-shipped",
  "shipped",
  "out-for-delivery",
  "delivery-failed",
  "ready-for-pickup",
]);

const isSent = ({ status }: StatedShipment) => status === "delivered" || moving.has(status);

/** What to say about several parcels: first the one that somebody has to do something about. */
function countParcels(
  shipments: readonly StatedShipment[],
): [count: number, state: ParcelCount] | undefined {
  const count = (state: string) => shipments.filter(({ status }) => status === state).length;
  for (const state of ["delivery-failed", "ready-for-pickup", "delivered"] as const) {
    const found = count(state);
    // All delivered is what the label says.
    if (found > 0 && (found < shipments.length || state !== "delivered")) return [found, state];
  }
  const sent = shipments.filter(isSent).length;
  return sent > 0 && sent < shipments.length ? [sent, "sent"] : undefined;
}

/**
 * What an order's state is called. Give it the order itself when it may come in several parcels, and
 * `detail` says how many have arrived. A state that isn't known has a neutral tone and its own text.
 */
export function orderStatus(
  order:
    | Code<OrderStatusCode>
    | { status: Code<OrderStatusCode>; shipments?: readonly StatedShipment[] | undefined },
  labels: OrderLabels = {},
): OrderStatusText {
  const { status, shipments = [] } =
    typeof order === "object" && order !== null ? order : { status: order };
  const text = textOf(orders, status, labels.order, labels);
  // What became of the parcels says nothing any more once the order is closed.
  const counted =
    shipments.length > 1 && !closed.has(status) && status !== "cancel-requested"
      ? countParcels(shipments)
      : undefined;
  if (!counted) return text;
  const [count, state] = counted;
  const say = labels.parcels ?? ((n, of, what) => `${n} of ${of} parcels ${parcelWords[what]}`);
  return { ...text, detail: say(count, shipments.length, state) };
}

/** Marks where a way stands. One that isn't on the way at all has no steps. */
function progress(
  text: OrderStateText,
  steps: OrderStep[],
  current: string,
  done: string,
): OrderProgress {
  const known = steps.some(({ id }) => id === current);
  return {
    ...text,
    steps: known ? steps : [],
    current: known && current !== done ? current : null,
  };
}

/**
 * What a parcel's state is called, with the steps for Delivery Tracker:
 * `<DeliveryTracker steps={steps} current={current} />`. Say `pickup` for one that somebody collects;
 * without it only a parcel that is ready for it is known to be one.
 */
export function shipmentStatus(
  shipment: Code<ShipmentStatusCode> | (StatedShipment & { pickup?: unknown }),
  labels: OrderLabels = {},
): OrderProgress {
  const { status, pickup } =
    typeof shipment === "object" && shipment !== null
      ? shipment
      : { status: shipment, pickup: false };
  const { preparing, shipped, delivered } = orders;
  const named = {
    preparing,
    shipped,
    delivered,
    "out-for-delivery": orders["out-for-delivery"],
    "delivery-failed": orders["delivery-failed"],
    "ready-for-pickup": orders["ready-for-pickup"],
  };
  const own = { ...labels.order, ...labels.shipment };
  const say = (code: ShipmentStatusCode) => textOf(named, code, own, labels);
  const collects = Boolean(pickup) || status === "ready-for-pickup";
  const failed = status === "delivery-failed";
  const collected = labels.collected ?? "Collected";

  const text = textOf(named, status, own, labels);
  const steps: OrderStep[] = (
    [
      "preparing",
      "shipped",
      collects ? "ready-for-pickup" : failed ? "delivery-failed" : "out-for-delivery",
      "delivered",
    ] as const
  ).map((id) => ({
    id,
    label: collects && id === "delivered" ? collected : say(id).label,
    ...(id === "delivery-failed" && { status: "failed" as const }),
  }));
  return progress(
    collects && status === "delivered" ? { ...text, label: collected } : text,
    steps,
    status,
    "delivered",
  );
}

/** What a return's state is called, with the steps for Delivery Tracker up to the refund. */
export function returnStatus(
  status: Code<ReturnStatusCode>,
  labels: OrderLabels = {},
): OrderProgress {
  // A shop can refuse at any step, and which it was isn't known: nothing between is said to be done.
  const ids: ReturnStatusCode[] =
    status === "refused"
      ? ["requested", "refused"]
      : ["requested", "label-ready", "sent", "received", "checked", "refunded"];
  const steps = ids.map((id) => ({
    id,
    label: textOf(returns, id, labels.returns, labels).label,
    ...(id === "refused" && { status: "failed" as const }),
  }));
  return progress(textOf(returns, status, labels.returns, labels), steps, status, "refunded");
}

/** The last day, "2026-11-03", which counts to its end in the shop's zone. Or a moment. */
export type OrderLimit = PlainDate | InstantLike;

/** What the actions depend on. Your order can have more; what it leaves out sets no limit. */
export interface ActionableOrder {
  status: Code<OrderStatusCode>;
  shipments?: readonly StatedShipment[] | undefined;
  lines?: readonly { notReturnable?: string | undefined }[] | undefined;
  /** Set when somebody collects it: there is no address to change. */
  pickup?: unknown | undefined;
  payBy?: OrderLimit | null | undefined;
  cancelBy?: OrderLimit | null | undefined;
  changeAddressBy?: OrderLimit | null | undefined;
  returnBy?: OrderLimit | null | undefined;
  /** Until when somebody can withdraw from the contract, where the law says so. Without it, no such action. */
  withdrawBy?: OrderLimit | null | undefined;
  /** Whether there is an invoice. Default: once the order is paid. */
  hasInvoice?: boolean | undefined;
}

export interface OrderActionsOptions {
  /** The shop's zone, in which its days end: "Europe/Vienna". */
  timeZone: TimeZoneId;
  /** The language of the dates in the reasons. Default "en-US", so that a server and a browser agree. */
  locale?: Intl.LocalesArgument | undefined;
  /** How many days people have to send something back, for the reason why they can't any more. */
  returnDays?: number | undefined;
  labels?: OrderLabels | undefined;
}

export type OrderAction = {
  id: OrderActionId;
  label: string;
  /** The date that your order gives for it. */
  until?: OrderLimit | undefined;
} & (
  | { allowed: true; reason?: undefined }
  | {
      allowed: false;
      /** Why not, for people to read. */
      reason: string;
    }
);

/**
 * What a customer can do with an order, always in the same order. What isn't possible yet, or not any
 * more, stays in the list with a reason to show, so that nobody hunts for a button that was there last
 * week. Only what never was a question is left out, such as paying for an order that is paid.
 */
export function orderActions(
  order: ActionableOrder,
  now: InstantLike,
  options: OrderActionsOptions,
): OrderAction[] {
  const { timeZone, locale = "en-US", returnDays, labels = {} } = options;
  const { status, shipments = [], lines = [] } = order;
  const own = labels.reasons ?? {};
  const why = { ...reasonWords, ...own } as OrderReasons;
  for (const name of Object.keys(reasonWords) as (keyof OrderReasons)[]) {
    if (own[name] === undefined) Object.assign(why, { [name]: reasonWords[name] });
  }

  const moment = epochOf(now);
  const wallNow = toWallTime(moment, timeZone);
  const isOver = (limit: OrderLimit) =>
    isPlainDate(limit) ? wallNow.slice(0, 10) > limit : moment >= epochOf(limit);
  const write = (limit: OrderLimit) => {
    const isDay = isPlainDate(limit);
    const wall = isDay ? limit : toWallTime(limit, timeZone);
    const parts: DateParts = {
      day: "numeric",
      month: "long",
      ...(wall.slice(0, 4) !== wallNow.slice(0, 4) && { year: "numeric" }),
      ...(!isDay && { hour: "numeric", minute: "2-digit" }),
    };
    return formatDate(wall, { locale, parts });
  };

  const actions: OrderAction[] = [];
  /** `reason` is why it isn't possible whatever the date. */
  const add = (
    id: OrderActionId,
    reason?: string | false,
    limit?: OrderLimit | null,
    ended?: (date: string) => string,
  ) => {
    const over =
      !reason && limit != null && ended && isOver(limit) ? ended(write(limit)) : undefined;
    const no = reason || over;
    actions.push({
      id,
      label: labels.actions?.[id] ?? actionWords[id],
      ...(limit != null && { until: limit }),
      ...(no ? { allowed: false, reason: no } : { allowed: true }),
    });
  };

  const isWaiting = waiting.has(status);
  const isClosed = closed.has(status);
  const cancelled = status === "cancelled";
  const stopping = status === "cancel-requested";
  const wasSent = status === "delivered" || moving.has(status) || shipments.some(isSent);
  // In a state that isn't known here, a last day for sending back says that something has come.
  const arrived =
    status === "delivered" ||
    status === "returned" ||
    (order.returnBy != null && !isWaiting && !moving.has(status) && !stopping) ||
    shipments.some((shipment) => shipment.status === "delivered");
  const asked = stopping && why.cancelAsked;

  if (status === "awaiting-payment") add("pay", undefined, order.payBy, why.payEnded);
  if (wasSent || isWaiting) add("track", !wasSent && why.notSent);

  if (isWaiting || stopping || wasSent || cancelled) {
    const never = cancelled ? why.cancelled : asked || (wasSent && why.alreadySent);
    if (!isClosed || cancelled) {
      add("cancel", never, never ? undefined : order.cancelBy, why.cancelEnded);
      if (!order.pickup) {
        add("change-address", never, never ? undefined : order.changeAddressBy, why.changeEnded);
      }
    }
  }

  const fixed = lines.length > 0 && lines.every((line) => line.notReturnable);
  if (arrived || isWaiting || moving.has(status)) {
    const [first] = lines;
    const same = lines.every((line) => line.notReturnable === first?.notReturnable);
    const never =
      (status === "returned" && why.sentBack) ||
      (status === "refunded" && why.refunded) ||
      (cancelled && why.cancelled) ||
      (fixed && ((same && first?.notReturnable) || why.notReturnable)) ||
      (!arrived && why.notArrived);
    add("return", never, never ? undefined : order.returnBy, (date) =>
      why.returnEnded(date, returnDays),
    );
  }
  if (order.withdrawBy != null && !isClosed) {
    add("withdraw", undefined, order.withdrawBy, why.withdrawEnded);
  }

  const { hasInvoice } = order;
  if (hasInvoice || !cancelled) {
    const unpaid = status === "awaiting-payment" && why.notPaid;
    add("invoice", !hasInvoice && (unpaid || (hasInvoice === false && why.noInvoice)));
  }
  add("again");
  if (arrived || isWaiting || moving.has(status)) add("review", !arrived && why.notArrived);
  add("help");
  return actions;
}
