import { confirm } from "glowyx-ui";
import { numberText } from "./money";

/** Asks before orders are cancelled. Pages load it with the first question. */
export const askToCancel = (orders: { id: string } | { count: number }) => {
  const one = "id" in orders ? `order ${orders.id}` : orders.count === 1 ? "this order" : null;
  return confirm({
    title: `Cancel ${one ?? `${numberText("count" in orders ? orders.count : 1)} orders`}?`,
    description: one
      ? "It leaves the lists of what waits. You can take it back afterwards."
      : "Those that have left already stay as they are. You can take it back afterwards.",
    action: one ? "Cancel the order" : "Cancel them",
    cancel: one ? "Keep it" : "Keep them",
    variant: "destructive",
  });
};
