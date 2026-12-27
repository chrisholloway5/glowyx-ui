import { describe, expect, expectTypeOf, it } from "vitest";
import type { DeliveryTrackerStepData } from "../components/ui/delivery-tracker.js";
import {
  type ActionableOrder,
  type OrderAction,
  type OrderActionId,
  type OrderActionsOptions,
  type OrderLabels,
  type OrderStatusCode,
  type OrderStep,
  orderActions,
  orderStatus,
  type ReturnStatusCode,
  returnStatus,
  type ShipmentStatusCode,
  shipmentStatus,
} from "./order-states.js";
import type {
  ShopOrder,
  ShopOrderStatus,
  ShopReturnStatus,
  ShopShipmentStatus,
} from "./shop-data.js";

const vienna: OrderActionsOptions = { timeZone: "Europe/Vienna", locale: "en-GB" };
const now = "2026-01-12T14:05:00+01:00";

const actionsOf = (
  order: ActionableOrder,
  at = now,
  options: Partial<OrderActionsOptions> = {},
): Partial<Record<OrderActionId, OrderAction>> =>
  Object.fromEntries(
    orderActions(order, at, { ...vienna, ...options }).map((action) => [action.id, action]),
  );

const parcels = (...states: ShipmentStatusCode[]) => states.map((status) => ({ status }));

it("speaks the codes of the shop templates, and the steps of Delivery Tracker", () => {
  expectTypeOf<OrderStatusCode>().toEqualTypeOf<ShopOrderStatus>();
  expectTypeOf<ShipmentStatusCode>().toEqualTypeOf<ShopShipmentStatus>();
  expectTypeOf<ReturnStatusCode>().toEqualTypeOf<ShopReturnStatus>();
  expectTypeOf<ShopOrder>().toExtend<ActionableOrder>();
  expectTypeOf<OrderStep>().toExtend<DeliveryTrackerStepData>();
});

describe("orderStatus", () => {
  it("has words and a tone for a state", () => {
    expect(orderStatus("delivered")).toEqual({ label: "Delivered", tone: "success" });
    expect(orderStatus({ status: "delivery-failed" })).toEqual({
      label: "Delivery failed",
      tone: "error",
    });
  });

  it.each([
    ["ON_HOLD", "On hold"],
    ["in-customs", "In customs"],
    ["Held by customs", "Held by customs"],
    ["constructor", "Constructor"],
    ["", "Unknown"],
  ])("gives the unknown state %j a neutral tone and its own text", (code, label) => {
    expect(orderStatus(code)).toEqual({ label, tone: "default" });
    expect(shipmentStatus(code)).toEqual({ label, tone: "default", steps: [], current: null });
    expect(returnStatus(code)).toEqual({ label, tone: "default", steps: [], current: null });
  });

  it("survives a state that isn't there at all", () => {
    expect(orderStatus(null as never).label).toBe("Unknown");
    expect(orderStatus({ status: undefined as never }).label).toBe("Unknown");
  });

  it.each([
    [parcels("delivered", "delivered", "shipped"), "2 of 3 parcels delivered"],
    [parcels("shipped", "preparing", "preparing"), "1 of 3 parcels sent"],
    [parcels("delivered", "delivery-failed"), "1 of 2 parcels couldn't be delivered"],
    [parcels("ready-for-pickup", "delivered"), "1 of 2 parcels ready to collect"],
    [parcels("delivered", "delivered"), undefined],
    [parcels("shipped", "shipped"), undefined],
    [parcels("delivered"), undefined],
    [[], undefined],
  ])("counts the parcels of %j", (shipments, detail) => {
    expect(orderStatus({ status: "partly-shipped", shipments }).detail).toBe(detail);
  });

  it("says nothing about the parcels of a closed order", () => {
    const shipments = parcels("delivered", "shipped");
    expect(orderStatus({ status: "refunded", shipments }).detail).toBeUndefined();
  });
});

describe("the steps", () => {
  it("lead a parcel to the door", () => {
    const { steps, current } = shipmentStatus("out-for-delivery");
    expect(steps.map(({ label }) => label)).toEqual([
      "Being prepared",
      "On its way",
      "Out for delivery",
      "Delivered",
    ]);
    expect(current).toBe("out-for-delivery");
    // All of them are done, so it isn't "at" the last one.
    expect(shipmentStatus({ status: "delivered" }).current).toBeNull();
  });

  it("mark the one that failed", () => {
    const { steps, current } = shipmentStatus("delivery-failed");
    expect(steps[2]).toEqual({
      id: "delivery-failed",
      label: "Delivery failed",
      status: "failed",
    });
    expect(current).toBe("delivery-failed");
  });

  it("lead to a counter for what is collected", () => {
    const labels = (status: ShipmentStatusCode, pickup?: boolean) =>
      shipmentStatus({ status, pickup }).steps.map(({ label }) => label);
    const wanted = ["Being prepared", "On its way", "Ready to collect", "Collected"];
    expect(labels("ready-for-pickup")).toEqual(wanted);
    expect(labels("shipped", true)).toEqual(wanted);
    expect(shipmentStatus({ status: "delivered", pickup: true }).label).toBe("Collected");
  });

  it("lead a return to its refund, and say nothing they don't know of a refused one", () => {
    expect(returnStatus("sent")).toMatchObject({ label: "On its way back", current: "sent" });
    expect(returnStatus("sent").steps).toHaveLength(6);
    expect(returnStatus("refunded").current).toBeNull();
    const refused = returnStatus("refused");
    expect(refused.steps.map(({ id }) => id)).toEqual(["requested", "refused"]);
    expect(refused).toMatchObject({ tone: "error", current: "refused" });
  });
});

describe("orderActions", () => {
  const delivered: ActionableOrder = { status: "delivered", returnBy: "2026-01-12" };

  it("allows a return until the end of the last day in the shop's zone", () => {
    // In UTC it is the 12th still, or already, whatever the server's own zone is.
    expect(actionsOf(delivered, "2026-01-12T22:59:59Z").return).toEqual({
      id: "return",
      label: "Return items",
      allowed: true,
      until: "2026-01-12",
    });
    expect(actionsOf(delivered, "2026-01-12T23:00:00Z").return?.allowed).toBe(false);
    const inHonolulu = { timeZone: "Pacific/Honolulu" };
    expect(actionsOf(delivered, "2026-01-13T09:59:59Z", inHonolulu).return?.allowed).toBe(true);
  });

  it("says since when something isn't possible any more", () => {
    const reason = (at: string, options?: Partial<OrderActionsOptions>) =>
      actionsOf(delivered, at, options).return?.reason;
    const later = "2026-02-01T10:00:00Z";
    expect(reason(later)).toBe("Sending back was possible until 12 January.");
    expect(reason(later, { returnDays: 60 })).toBe("The 60 days ended on 12 January.");
    expect(reason(later, { returnDays: 60, locale: undefined })).toBe(
      "The 60 days ended on January 12.",
    );
    expect(reason("2027-02-01T10:00:00Z")).toBe("Sending back was possible until 12 January 2026.");
  });

  it("takes a moment as well as a day", () => {
    const order = { status: "placed", cancelBy: "2026-01-12T13:30:00Z" };
    expect(actionsOf(order, "2026-01-12T13:29:59Z").cancel?.allowed).toBe(true);
    const over = actionsOf(order, "2026-01-12T13:30:00Z").cancel;
    expect(over?.allowed).toBe(false);
    expect(over?.reason).toMatch(/^Cancelling was possible until 12 January (at|,)? ?14:30\.$/);
  });

  it("has a reason for whatever isn't allowed, in every state", () => {
    const states: string[] = [
      "placed",
      "awaiting-payment",
      "preparing",
      "partly-shipped",
      "shipped",
      "out-for-delivery",
      "delivered",
      "delivery-failed",
      "ready-for-pickup",
      "cancel-requested",
      "cancelled",
      "returned",
      "refunded",
      "ON_HOLD",
    ];
    for (const status of states) {
      const actions = orderActions({ status }, now, vienna);
      for (const { allowed, reason, label } of actions) {
        expect(label).toBeTruthy();
        expect(Boolean(reason)).toBe(!allowed);
      }
      expect(new Set(actions.map(({ id }) => id)).size).toBe(actions.length);
      expect(actions.at(-1)).toMatchObject({ id: "help", allowed: true });
    }
  });

  const allowed = (order: ActionableOrder) =>
    orderActions(order, now, vienna)
      .filter((action) => action.allowed)
      .map(({ id }) => id);
  const refused = (order: ActionableOrder) =>
    orderActions(order, now, vienna)
      .filter((action) => !action.allowed)
      .map(({ id }) => id);

  it.each<[string, OrderActionId[], OrderActionId[]]>([
    [
      "awaiting-payment",
      ["pay", "cancel", "change-address", "again", "help"],
      ["track", "return", "invoice", "review"],
    ],
    [
      "placed",
      ["cancel", "change-address", "invoice", "again", "help"],
      ["track", "return", "review"],
    ],
    [
      "shipped",
      ["track", "invoice", "again", "help"],
      ["cancel", "change-address", "return", "review"],
    ],
    [
      "delivered",
      ["track", "return", "invoice", "again", "review", "help"],
      ["cancel", "change-address"],
    ],
    ["cancel-requested", ["invoice", "again", "help"], ["cancel", "change-address"]],
    ["cancelled", ["again", "help"], ["cancel", "change-address"]],
    ["returned", ["invoice", "again", "review", "help"], ["return"]],
    ["refunded", ["invoice", "again", "help"], []],
    ["ON_HOLD", ["invoice", "again", "help"], []],
  ])("knows what goes with %s", (status, yes, no) => {
    expect(allowed({ status })).toEqual(yes);
    expect(refused({ status })).toEqual(no);
  });

  it("lets the parcel that has come go back while the other is on its way", () => {
    const order = { status: "partly-shipped", shipments: parcels("delivered", "preparing") };
    expect(allowed(order)).toEqual(["track", "return", "invoice", "again", "review", "help"]);
  });

  it("waits for the goods, though the last day for a return is set from the start", () => {
    const returnBy = "2026-02-20";
    expect(actionsOf({ status: "shipped", returnBy }).return?.reason).toBe(
      "Possible once it has arrived.",
    );
    // A shop system's own word for "delivered".
    expect(actionsOf({ status: "FULFILLED", returnBy }).return?.allowed).toBe(true);
  });

  it("gives the shop's own reason when nothing in it can go back", () => {
    const why = "Cut to your measure.";
    const lines = [{ notReturnable: why }, { notReturnable: why }];
    expect(actionsOf({ ...delivered, lines }).return?.reason).toBe(why);
    expect(
      actionsOf({ ...delivered, lines: [{ notReturnable: why }, { notReturnable: "Food." }] })
        .return?.reason,
    ).toBe("These items can't be sent back.");
    expect(actionsOf({ ...delivered, lines: [...lines, {}] }).return?.allowed).toBe(true);
  });

  it("knows of withdrawing only what the order says", () => {
    expect(actionsOf({ status: "shipped" }).withdraw).toBeUndefined();
    const order = { status: "shipped", withdrawBy: "2026-01-20" };
    expect(actionsOf(order).withdraw).toMatchObject({ allowed: true, until: "2026-01-20" });
    expect(actionsOf(order, "2026-01-21T08:00:00Z").withdraw?.reason).toBe(
      "The time to withdraw ended on 20 January.",
    );
  });

  it("changes no address of what is collected, and has no invoice that isn't there", () => {
    const actions = actionsOf({ status: "placed", pickup: {}, hasInvoice: false });
    expect(actions["change-address"]).toBeUndefined();
    expect(actions.invoice?.reason).toBe("It isn't ready yet.");
    expect(actionsOf({ status: "cancelled", hasInvoice: true }).invoice?.allowed).toBe(true);
  });
});

it("says everything in another language", () => {
  const german: OrderLabels = {
    order: { shipped: "Unterwegs", delivered: "Zugestellt" },
    shipment: { shipped: "Paket unterwegs" },
    returns: { sent: "Auf dem Rückweg" },
    parcels: (count, of) => `${count} von ${of} Paketen zugestellt`,
    unknown: "Unbekannt",
    actions: { return: "Zurücksenden" },
    reasons: {
      returnEnded: (date, days) => `Die ${days} Tage endeten am ${date}.`,
      notSent: undefined,
    },
  };
  expect(
    orderStatus({ status: "shipped", shipments: parcels("delivered", "shipped") }, german),
  ).toEqual({ label: "Unterwegs", tone: "info", detail: "1 von 2 Paketen zugestellt" });
  expect(shipmentStatus("shipped", german).label).toBe("Paket unterwegs");
  expect(shipmentStatus("shipped", german).steps[3]?.label).toBe("Zugestellt");
  expect(returnStatus("sent", german).label).toBe("Auf dem Rückweg");
  expect(orderStatus("", german).label).toBe("Unbekannt");
  const options = { labels: german, locale: "de-AT", returnDays: 60 };
  const order = { status: "delivered", returnBy: "2025-11-03" };
  expect(actionsOf(order, now, options).return).toMatchObject({
    label: "Zurücksenden",
    reason: "Die 60 Tage endeten am 3. November 2025.",
  });
  // A word that is left out stays English, and is never "undefined".
  expect(actionsOf({ status: "placed" }, now, options).track?.reason).toBe(
    "Nothing has been sent yet.",
  );
});
