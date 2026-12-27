import { sampleOrders } from "glowyx-ui";
import { order, type TrackedAnswer, type TrackedOrder } from "./order-tracking-data";

const placed = sampleOrders.find(({ number }) => number === order?.number);
if (!order || !placed) throw new Error("There is no sample order 5306.");

/** All that the shop knows of the sample, for the one whose order it is. */
export const wholeOrder: TrackedOrder = {
  ...order,
  isKnown: true,
  parcels: order.parcels.map((parcel, at) => ({
    ...parcel,
    whole: {
      address: placed.addresses.delivery,
      contents: placed.shipments[at]?.lines.map(({ lineId, quantity }) => ({
        name: placed.lines.find(({ id }) => id === lineId)?.name ?? "",
        quantity,
      })),
      ...(at === 0 && { leftAt: "Tomas, at number 14/8" }),
    },
  })),
};

/**
 * Stands in for your server, and knows one order: 5306 of ida@example.com. Yours looks for both together, says
 * the same whichever of them is wrong, and allows a few tries an hour.
 */
export async function findSample({
  number,
  email,
}: {
  number: string;
  email: string;
}): Promise<TrackedAnswer> {
  await new Promise((resolve) => setTimeout(resolve, 600));
  return number === wholeOrder.number && email.toLowerCase() === placed?.customer.email
    ? { order: wholeOrder }
    : { error: "" };
}
