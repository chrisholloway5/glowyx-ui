"use client";

import {
  Button,
  DeliveryTracker,
  OrderSummary,
  OrderSummaryHeader,
  OrderSummaryRow,
  OrderSummaryRows,
  OrderSummaryTotal,
  useNow,
} from "glowyx-ui";
import { type Ref, useEffect, useState } from "react";
import { hours, kitchen, money } from "@/content/house";
import { order as words } from "@/content/words";
import { clockOf, sayNear } from "@/lib/moments";
import { dishOf, priceOfLine } from "@/lib/orders";
import { findOrder, type Order } from "@/lib/server";
import { PageHead } from "./page-head";

const MINUTE = 60_000;

export interface OrderKeptProps {
  code: string;
  titleRef: Ref<HTMLHeadingElement>;
  onAgain: () => void;
}

/** Where an order stands: the minute at which it comes, what happens until then, and what it costs. */
export function OrderKept({ code, titleRef, onAgain }: OrderKeptProps) {
  const [order, setOrder] = useState<Order | null>();
  const now = useNow() ?? 0;

  useEffect(() => {
    const control = new AbortController();
    findOrder(code, control.signal).then(setOrder, () => {
      if (!control.signal.aborted) setOrder(null);
    });
    return () => control.abort();
  }, [code]);

  if (!order || !now) {
    return [
      <PageHead
        key="head"
        title={order === null ? words.status.lost : words.status.looking}
        text={order === null ? words.status.lostText : undefined}
        titleRef={titleRef}
        live
      >
        {order === null && (
          <Button className="mt-8" onClick={onAgain}>
            {words.status.again}
          </Button>
        )}
      </PageHead>,
    ];
  }

  const { name, way, at, placed, lines, sums, tip } = order;
  const { steps } = words.status;
  const there = new Date(at).getTime();
  const left = Math.max(0, Math.ceil((there - now) / MINUTE));
  const leaves = there - (way === "bring" ? kitchen.driving * MINUTE : 0);
  const begins = leaves - kitchen.cooking * MINUTE;
  const current = now >= there ? null : now >= leaves ? "way" : now >= begins ? "cooking" : "taken";
  // The head keeps its place in the page while the order loads, and the focus stays in it.
  return [
    <PageHead key="head" title={words.status.title(name)} titleRef={titleRef} live>
      <p className="mt-6 text-muted-foreground">{words.status[way]}</p>
      <p className="font-serif text-7xl leading-none md:text-8xl">
        <time dateTime={at}>{clockOf(at)}</time>
      </p>
      <p role="status" className="mt-3">
        {current === null
          ? words.status.now[way]
          : left <= 90
            ? words.status.minutes(left)
            : sayNear(at, now)}
      </p>
    </PageHead>,
    <div key="order" className="mx-auto grid max-w-xl gap-12 px-4 pb-24">
      <DeliveryTracker
        timeZone={hours.timeZone}
        locale={money.locale}
        current={current}
        steps={[
          { id: "taken", label: steps.taken, at: placed },
          {
            id: "cooking",
            label: steps.cooking,
            at: now >= begins ? new Date(begins).toISOString() : null,
          },
          ...(way === "bring" ? [{ id: "way", label: steps.way }] : []),
          {
            id: "there",
            label: way === "bring" ? steps.there : steps.ready,
            at: current === null ? at : null,
          },
        ]}
      />
      <OrderSummary
        total={sums.total}
        variant="receipt"
        labels={{ title: `${words.status.code} ${code}` }}
      >
        <OrderSummaryHeader />
        <OrderSummaryRows>
          {lines.map((line) => (
            <OrderSummaryRow
              key={line.id}
              label={`${line.quantity} × ${dishOf(line)?.name}`}
              value={Number(priceOfLine(line)) * line.quantity}
            />
          ))}
          {way === "bring" && (
            <OrderSummaryRow label={words.checkout.delivery} value={sums.delivery} free />
          )}
          {tip > 0 && (
            <OrderSummaryRow label={`${words.checkout.thanks}, ${tip}%`} value={sums.tip} />
          )}
        </OrderSummaryRows>
        <OrderSummaryTotal />
      </OrderSummary>
      <div className="text-center">
        <p className="text-muted-foreground text-sm">{words.status.keep}</p>
        <Button variant="outline" className="mt-5" onClick={onAgain}>
          {words.status.again}
        </Button>
      </div>
    </div>,
  ];
}
