import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "order-states",
  title: "Order States",
  description:
    "What each state of an order, parcel, return or refund is called and what it allows.",
  exports: [
    "OrderAction",
    "OrderActionId",
    "OrderActionsOptions",
    "OrderLabels",
    "OrderProgress",
    "OrderStateText",
    "OrderStatusCode",
    "OrderStatusText",
    "OrderStep",
    "ReturnStatusCode",
    "ShipmentStatusCode",
    "orderActions",
    "orderStatus",
    "returnStatus",
    "shipmentStatus",
  ],
  size: {
    limit: 3000,
    why: "Half of it is words: the names of 26 states and 10 actions, and the 17 reasons why something can't be done.",
  },
} as const satisfies Item;
