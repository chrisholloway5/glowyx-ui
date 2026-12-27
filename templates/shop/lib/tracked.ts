import type { TrackedOrder, TrackedParcel } from "@/components/order-tracking/order-tracking-data";
import { site } from "@/content/pages";
import type { PlacedOrder } from "./server";

/** An order as the page that follows it takes it. Who sees it has said its number and address, so all of it is shown. */
export function trackedOf(order: PlacedOrder, asOf: string): TrackedOrder {
  const { number, lines, shipments, addresses, pickup, pickupCode, expected } = order;
  const nameOf = (id: string) => lines.find((line) => line.id === id)?.name ?? "";
  const all = lines.map(({ id, quantity }) => ({ lineId: id, quantity }));
  const contents = (parts: readonly { lineId: string; quantity: number }[]) =>
    parts.map(({ lineId, quantity }) => ({ name: nameOf(lineId), quantity }));

  if (pickup) {
    const { name, address, until } = pickup;
    return {
      ...{ number, asOf, isKnown: true },
      parcels: [
        {
          id: "1",
          state: order.status === "ready-for-pickup" ? "ready-for-pickup" : "preparing",
          arrives: expected[0],
          events: [],
          pickup: { name, address, until, hours: site.counterHours },
          whole: { contents: contents(all), ...(pickupCode && { code: pickupCode }) },
        },
      ],
    };
  }
  const { delivery } = addresses;
  const parcels: TrackedParcel[] = shipments.map((parcel) => ({
    ...{ id: parcel.id, state: parcel.status as TrackedParcel["state"], events: parcel.events },
    ...{ arrives: parcel.arrives, carrier: parcel.carrier, trackingNumber: parcel.trackingNumber },
    town: delivery.city,
    whole: { address: delivery, contents: contents(parcel.lines) },
  }));
  // Until it leaves there is one parcel, with all of it.
  const waiting: TrackedParcel = {
    ...{ id: "1", state: "preparing", arrives: expected, events: [], town: delivery.city },
    whole: { address: delivery, contents: contents(all) },
  };
  return { number, asOf, isKnown: true, parcels: parcels.length > 0 ? parcels : [waiting] };
}
