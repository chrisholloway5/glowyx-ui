import { useRemembered } from "glowyx-ui";
import { useCallback, useMemo } from "react";
import { keptDays } from "@/content/shop";

/** An order that was made or looked up on this device. The rest of it the server has. */
export interface KnownOrder {
  number: string;
  email: string;
}

const isOrder = (raw: unknown): raw is KnownOrder => {
  const { number, email } = (raw ?? {}) as Partial<KnownOrder>;
  return typeof number === "string" && typeof email === "string";
};

/** One list for good: a new one each time would count as a change, and the pages would ask the server without end. */
const none: KnownOrder[] = [];

/** The orders of this device: only their numbers and the addresses they were made with. */
export function useOrders() {
  const { value, setValue, known, forget } = useRemembered<KnownOrder[]>("shop-orders", {
    defaultValue: none,
    days: keptDays.orders,
    parse: (raw) => (Array.isArray(raw) ? raw.filter(isOrder) : undefined),
  });
  const add = useCallback(
    ({ number, email }: KnownOrder) =>
      setValue((last) => [
        { number, email },
        ...last.filter((each) => each.number !== number).slice(0, 19),
      ]),
    [setValue],
  );
  return useMemo(() => ({ orders: value, known, add, forget }), [value, known, add, forget]);
}
