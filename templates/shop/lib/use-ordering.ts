import { useRouter } from "next/navigation";
import { useCallback, useRef } from "react";
import type { Till } from "@/components/till";
import { pages } from "@/content/pages";
import { checkoutWords } from "@/content/till-words";
import { answers } from "@/content/words";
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
export function useOrdering({ basket, setLate }: Pick<Till, "basket" | "setLate">) {
  const { replace } = useRouter();
  const { add } = useOrders();
  const { sent, setSent, forgetSent } = useSentOrder();
  const { takeOut, nameOrder } = basket;
  /** The id of the one that went off from this page. */
  const own = useRef<string>(undefined);

  const settle = useCallback(
    (answer: OrderAnswer, order: SentOrder): OrderAnswer => {
      if ("status" in answer) return answer;
      if ("number" in answer) {
        add({ number: answer.number, email: order.email });
        const { id, asked, lines } = order;
        takeOut({ order: id, number: answer.number, asked }, lines);
      } else {
        // The bank or your server may remember what became of an id. The next try is another order.
        nameOrder(order.id);
      }
      forgetSent(order.id);
      return answer;
    },
    [add, takeOut, nameOrder, forgetSent],
  );

  const send = async (request: OrderRequest): Promise<OrderAnswer> => {
    setLate(undefined);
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
        setLate({ number: answer.number, isEarlier: true });
        return answer;
      }
    }
    // The same order again, after an answer that never came: with the id that the server may have already. Else with
    // the one that lies in the basket: a window that sends in this very moment, and knows nothing of this, has it too.
    const again = sent?.what === what ? sent : undefined;
    const id = again?.id ?? (sent ? fresh : basket.order || fresh);
    const isOrdered = ({ id }: { id: string }) => request.lines.some((line) => line.id === id);
    const order = {
      id,
      what,
      asked: [...(again?.asked ?? []), fresh],
      at: Date.now(),
      email: String(request.values.email ?? ""),
      // As many as lie in the basket. When there were fewer, the page has said so, and the rest isn't kept waiting.
      lines: basket.lines.filter(isOrdered).map(({ id, quantity }) => ({ id, quantity })),
    };
    own.current = id;
    setSent(order);
    return settle(await placeOrder({ ...request, id }), order);
  };

  /** How the order ended whose answer is missing. `asked` is the id that the steps of the till have for it. */
  const check = async (asked: string): Promise<OrderAnswer> => {
    // Another window may have heard it before this one did.
    const mine = basket.done.find(({ order }) => order === own.current);
    if (mine) return { number: mine.number };
    if (sent) return settle(await checkOrder(sent.id), sent);
    if (own.current) return { error: answers.neverCame, notCharged: true, step: "check" };
    // It went off before this page was opened, and was settled on another one. What is in the basket now isn't ordered
    // yet, so nothing says thank you.
    const earlier = basket.done.find((one) => one.asked.includes(asked));
    if (earlier && basket.lines.length === 0) return { number: earlier.number };
    return { error: earlier ? checkoutWords.another(earlier.number) : checkoutWords.fresh };
  };

  /** Leads to the page that says thank you. Somebody who has gone on to look at something else is told there. */
  const tell = (answer: OrderAnswer) => {
    if ("status" in answer) return;
    if (!location.pathname.startsWith(pages.checkout.href)) {
      setLate("number" in answer ? { number: answer.number } : { error: answer.error });
    } else if ("number" in answer) {
      const { number } = answer;
      // Once whoever called has done its own part.
      setTimeout(() => replace(`/orders/thanks?${new URLSearchParams({ number })}`));
    }
  };

  return { sent, send, check, settle, tell };
}
