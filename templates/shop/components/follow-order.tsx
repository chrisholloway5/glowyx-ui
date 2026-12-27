"use client";

import { cn } from "cn";
import { buttonVariants, Link } from "glowyx-ui";
import { useMemo } from "react";
import { OrderTracking } from "@/components/order-tracking/order-tracking";
import { orderLinks, orderWords } from "@/content/order-words";
import { pages } from "@/content/pages";
import { findOrder } from "@/lib/server";
import { trackedOf } from "@/lib/tracked";
import { useShownOrder } from "@/lib/use-shown-order";
import { OrderState } from "./order-state";

/** With large text its words take a second line. */
const button = cn(
  buttonVariants({ variant: "outline" }),
  "h-auto min-h-10 max-w-full whitespace-normal py-1.5",
);

/** One order: where its parcel is. */
export function FollowOrder() {
  const { shown, find } = useShownOrder();
  const order = shown.state === "there" ? shown.order : undefined;
  const tracked = useMemo(() => order && trackedOf(order, new Date().toISOString()), [order]);
  if (shown.state !== "there" || !tracked || !order) {
    return (
      <OrderState
        title={pages.order.title}
        // An order without what is made of it is one that is just coming.
        shown={shown.state === "there" ? { state: "asking" } : shown}
        find={find}
      />
    );
  }
  const link = (href: string) => href.replace("{number}", encodeURIComponent(order.number));
  return (
    <>
      <OrderTracking
        order={tracked}
        onRefresh={async (last) => {
          const next = await findOrder(order.number, shown.email);
          return next ? trackedOf(next, new Date().toISOString()) : last;
        }}
      />
      <div className="px-4 pb-16 lg:px-8">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-3">
          <a href={link(orderLinks.thanks)} className={button}>
            {orderWords.whole}
          </a>
          {order.returnBy && (
            <a href={link(orderLinks.giveBack)} className={button}>
              {pages.giveBack.title}
            </a>
          )}
          {order.changeUntil && order.shipments.length === 0 && (
            <Link href={link(orderLinks.ask)}>{orderWords.leaves}</Link>
          )}
        </div>
      </div>
    </>
  );
}
