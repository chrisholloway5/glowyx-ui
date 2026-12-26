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
import type { Ref } from "react";
import { hours, kitchen, money } from "@/content/house";
import { lookUp, order as words } from "@/content/words";
import { clockOf, sayNear } from "@/lib/moments";
import { dishOf, priceOfLine } from "@/lib/orders";
import { findOrder } from "@/lib/server";
import { useLookUp } from "@/lib/use-look-up";
import { PageHead } from "./page-head";

const MINUTE = 60_000;

export interface OrderKeptProps {
  code: string;
  titleRef: Ref<HTMLHeadingElement>;
  /** After a press whose button is gone, and the focus with it. */
  focusTitle: () => void;
  onAgain: () => void;
}

/** Where an order stands: the minute at which it comes, what happens until then, and what it costs. */
export function OrderKept({ code, titleRef, focusTitle, onAgain }: OrderKeptProps) {
  const { found: order, failed, retry } = useLookUp(findOrder, code);
  const now = useNow() ?? 0;

  if (!order || !now) {
    const [title, text] = failed
      ? [lookUp.failed, lookUp.failedText]
      : order === null
        ? [words.status.lost, words.status.lostText]
        : [words.status.looking];
    return [
      <PageHead key="head" title={title} text={text} titleRef={titleRef} live>
        {failed && (
          <Button
            className="mt-8"
            onClick={() => {
              retry();
              focusTitle();
            }}
          >
            {lookUp.retry}
          </Button>
        )}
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
