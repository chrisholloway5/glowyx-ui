import { useRouter } from "next/navigation";
import { useCallback } from "react";
import type { Till } from "@/components/till";
import { pages } from "@/content/pages";
import { checkOrder, type OrderAnswer, type OrderRequest, placeOrder } from "./server";
import { useOrders } from "./use-orders";
import { readSent, type SentOrder, useSentOrder } from "./use-sent-order";

/** A short text for a long one, the same for the same. It says nothing of what is in it. */
function printOf(text: string): string {
  let print = 0x811c9dc5;
  for (const letter of text) print = Math.imul(print ^ (letter.codePointAt(0) ?? 0), 0x01000193);
  return (print >>> 0).toString(36);
}

/**
 * Sends an order, and settles it once the answer is there, whenever that is and in whichever tab: the goods leave the
 * basket, and the order stands under My orders. An order without an answer keeps its id, so it can't be paid for twice.
 */
export function useOrdering({
  basket,
  setArrived,
  setOrdered,
}: Pick<Till, "basket" | "setArrived" | "setOrdered">) {
  const { replace } = useRouter();
  const { add } = useOrders();
  const { sent, setSent, forgetSent } = useSentOrder();
  const { takeOut } = basket;

  const settle = useCallback(
    (answer: OrderAnswer, order: SentOrder): OrderAnswer => {
      if ("status" in answer) return answer;
      if ("number" in answer) {
        add({ number: answer.number, email: order.email });
        takeOut(order.id, order.lines);
        setOrdered(answer.number);
      }
      forgetSent(order.id);
      return answer;
    },
    [add, takeOut, setOrdered, forgetSent],
  );

  const send = async (request: OrderRequest): Promise<OrderAnswer> => {
    // Read anew: another window may have sent one a moment ago.
    const sent = readSent();
    const { id: fresh, ...rest } = request;
    const what = printOf(JSON.stringify(rest));
    // Another order, while nobody knows yet how the last one ended. If that one is placed, this one may be meant in its
    // place: it isn't sent, and the page says so. If it never came, it can't come any more.
    if (sent && sent.what !== what) {
      const answer = settle(await checkOrder(sent.id), sent);
      if ("status" in answer) return answer;
      if ("number" in answer) {
        setArrived({ number: answer.number, isEarlier: true });
        return answer;
      }
    }
    // The same order again, after an answer that never came: with the id that the server may have already.
    const id = sent?.what === what ? sent.id : fresh;
    const order = {
      id,
      what,
      at: Date.now(),
      email: String(request.values.email ?? ""),
      lines: request.lines,
    };
    setSent(order);
    return settle(await placeOrder({ ...request, id }), order);
  };

  /** Shows the page that says thank you, unless somebody has gone on to look at something else. */
  const thank = (number: string) => {
    if (!location.pathname.startsWith(pages.checkout.href)) return setArrived({ number });
    // Once whoever called has done its own part.
    setTimeout(() => replace(`/orders/thanks?${new URLSearchParams({ number })}`));
  };

  return { sent, send, settle, thank };
}
