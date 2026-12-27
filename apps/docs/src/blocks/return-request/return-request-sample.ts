import { sampleOrders } from "glowyx-ui";
import { order, type ReturnableOrder } from "./return-request-data";

const placed = sampleOrders.find(({ number }) => number === order?.number);

/**
 * Stands in for your server, and knows one order. Yours looks for both together, says the same whichever of them
 * is wrong, and allows a few tries an hour.
 */
export async function findSample({
  number,
  email,
}: {
  number: string;
  email: string;
}): Promise<{ order: ReturnableOrder } | { error: string }> {
  await new Promise((resolve) => setTimeout(resolve, 600));
  return order && number === order.number && email.toLowerCase() === placed?.customer.email
    ? { order }
    : { error: "" };
}
