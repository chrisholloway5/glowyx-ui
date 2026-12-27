"use client";

import { ReturnRequest } from "@/components/return-request/return-request";
import { orderLinks } from "@/content/order-words";
import { pages } from "@/content/pages";
import { sendBack } from "@/lib/server";
import { useShownOrder } from "@/lib/use-shown-order";
import { OrderState } from "./order-state";

/** Something goes back: which of it, what for, and how. */
export function GiveBack() {
  const { shown, find } = useShownOrder();
  if (shown.state !== "there") {
    return <OrderState title={pages.giveBack.title} {...{ shown, find }} />;
  }
  const { order, email } = shown;
  return (
    <ReturnRequest
      order={order}
      path={orderLinks.order}
      onSend={(request) => sendBack({ ...request, email })}
    />
  );
}
