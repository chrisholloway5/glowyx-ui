"use client";

import {
  HoverCard,
  HoverCardContent,
  HoverCardFacts,
  HoverCardHeader,
  HoverCardTrigger,
} from "glowyx-ui";
import { useRef } from "react";

interface Order {
  customer: string;
  total: string;
}

export default function HoverCardFailed() {
  const tries = useRef(0);

  // Stands in for a request that fails the first time.
  async function getOrder(): Promise<Order> {
    tries.current += 1;
    await new Promise((resolve) => setTimeout(resolve, 600));
    if (tries.current === 1) throw new Error("The server didn’t answer");
    return { customer: "Bakery Nordlys", total: "€184.50" };
  }

  return (
    <p className="text-sm">
      Refund for{" "}
      <HoverCard load={getOrder}>
        <HoverCardTrigger>order 2041</HoverCardTrigger>
        <HoverCardContent
          errorLabel="The order couldn’t be loaded"
          loadingLabel="Loading the order"
        >
          {(order: Order) => (
            <>
              <HoverCardHeader name="Order 2041" description={order.customer} />
              <HoverCardFacts items={[{ label: "Total", value: order.total }]} />
            </>
          )}
        </HoverCardContent>
      </HoverCard>
    </p>
  );
}
