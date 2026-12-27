import { addressField, useAddressState } from "glowyx-ui";
import { useCallback, useEffect, useState } from "react";
import { findOrder, type PlacedOrder } from "./server";
import { useOrders } from "./use-orders";

const fields = { number: addressField.text("") };

/** What a page has of an order: it still asks, nobody answers, it needs to be told which, or here it is. */
export type ShownOrder =
  | { state: "asking" }
  | { state: "failed"; again: () => void }
  | { state: "which"; number: string }
  | {
      state: "there";
      order: PlacedOrder;
      /** The address it was found with. */
      email: string;
      /** True when nothing else had the focus as it came. */
      mayFocus: boolean;
      again: () => void;
    };

/**
 * The order that the address of the page names, `?number=PW-20418`. On a device that has made or found it before, it is
 * there at once. Anybody else is asked for the e-mail address: the link alone opens nothing.
 */
export function useShownOrder() {
  const [{ number }, setAddress] = useAddressState(fields);
  const { orders, known, add } = useOrders();
  const email = orders.find((each) => each.number === number)?.email;
  const [found, setFound] = useState<{
    of: string;
    order: PlacedOrder | null;
    mayFocus: boolean;
  }>();
  const [failed, setFailed] = useState(false);
  const [turn, setTurn] = useState(0);
  const again = useCallback(() => setTurn((last) => last + 1), []);
  const key = `${number} ${email}`;

  const keep = useCallback((of: string, order: PlacedOrder | null) => {
    const { activeElement, body } = document;
    setFound({ of, order, mayFocus: !activeElement || activeElement === body });
  }, []);

  // biome-ignore lint/correctness/useExhaustiveDependencies: another turn asks the same once more
  useEffect(() => {
    if (!number || !email) return;
    const control = new AbortController();
    setFailed(false);
    findOrder(number, email, control.signal).then(
      (order) => !control.signal.aborted && keep(key, order),
      () => !control.signal.aborted && setFailed(true),
    );
    return () => control.abort();
  }, [number, email, key, keep, turn]);

  /** For the form. False when the two don't belong together. */
  const find = async (question: { number: string; email: string }): Promise<boolean> => {
    const order = await findOrder(question.number, question.email);
    if (!order) return false;
    keep(`${order.number} ${question.email}`, order);
    add({ number: order.number, email: question.email });
    setAddress({ number: order.number });
    return true;
  };

  const shown = ((): ShownOrder => {
    if (!known) return { state: "asking" };
    if (!number || !email) return { state: "which", number };
    if (found?.of === key) {
      const { order, mayFocus } = found;
      return order ? { state: "there", order, email, mayFocus, again } : { state: "which", number };
    }
    return failed ? { state: "failed", again } : { state: "asking" };
  })();
  return { shown, find, add };
}
