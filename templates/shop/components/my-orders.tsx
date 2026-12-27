"use client";

import { Button, Section, SectionDescription, SectionHeader, SectionTitle } from "glowyx-ui";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { OrderList, type OrderListProps } from "@/components/order-list/order-list";
import { orderWords } from "@/content/order-words";
import { pages } from "@/content/pages";
import { askLines, findOrder, type PlacedOrder } from "@/lib/server";
import { useOrders } from "@/lib/use-orders";
import { FindOrder } from "./find-order";
import { OrderHead, OrderState } from "./order-state";
import { useTill } from "./till";

/** The orders of this device, the newest first, and the way to any other. */
export function MyOrders() {
  const { orders, known, add, forget } = useOrders();
  const { basket, country, setAdded } = useTill();
  const { push } = useRouter();
  const [found, setFound] = useState<readonly PlacedOrder[]>();
  const [failed, setFailed] = useState(false);
  const [turn, setTurn] = useState(0);

  // biome-ignore lint/correctness/useExhaustiveDependencies: another turn asks the same once more
  useEffect(() => {
    if (!known) return;
    const control = new AbortController();
    setFailed(false);
    Promise.all(orders.map(({ number, email }) => findOrder(number, email, control.signal))).then(
      (all) => {
        if (control.signal.aborted) return;
        // One that the shop doesn't know any more is left out.
        const there = all.flatMap((order) => order ?? []);
        setFound(there.sort((a, b) => (a.placedAt < b.placedAt ? 1 : -1)));
      },
      () => !control.signal.aborted && setFailed(true),
    );
    return () => control.abort();
  }, [orders, known, turn]);

  const find = async (question: { number: string; email: string }) => {
    const order = await findOrder(question.number, question.email);
    if (!order) return false;
    add({ number: order.number, email: question.email });
    push(`/orders/order?${new URLSearchParams({ number: order.number })}`);
    return true;
  };

  /** Puts what an order held into the basket once more, at the prices of today. */
  const onAgain: OrderListProps["onAgain"] = async ({ lines }) => {
    const wanted = lines.map(({ variantId, quantity }) => ({ id: variantId, quantity }));
    const there = await askLines(wanted, country.code);
    for (const line of there) basket.add(line);
    if (there[0]) setAdded(there[0].id);
    const isThere = (id: string) => there.some((line) => line.id === id);
    return { missing: lines.flatMap((line) => (isThere(line.variantId) ? [] : [line.name])) };
  };

  if (failed || !found) {
    const again = () => setTurn((last) => last + 1);
    return (
      <OrderState
        title={pages.orders.title}
        shown={failed ? { state: "failed", again } : { state: "asking" }}
        find={find}
      />
    );
  }
  const { title, text } = orderWords.another;
  if (found.length === 0) {
    return (
      <OrderHead title={pages.orders.title} text={orderWords.none}>
        <h2 className="mt-0 mb-2 font-sign text-xl">{title}</h2>
        <p className="mt-0 mb-6 max-w-prose">{orderWords.find.text}</p>
        <FindOrder onFind={find} />
      </OrderHead>
    );
  }
  return (
    <>
      <OrderList title={pages.orders.title} orders={found} onAgain={onAgain} />
      <Section spacing="sm">
        <div className="mx-auto max-w-4xl">
          <SectionHeader className="mb-6">
            <SectionTitle size="sm">{title}</SectionTitle>
            <SectionDescription>{text}</SectionDescription>
          </SectionHeader>
          <FindOrder onFind={find} />
          <Button
            variant="link"
            className="mt-10 h-auto whitespace-normal px-0"
            onClick={() => {
              forget();
              // The basket knows the number of the last one.
              basket.forgetOrders();
            }}
          >
            {orderWords.forget}
          </Button>
        </div>
      </Section>
    </>
  );
}
