"use client";

import {
  formatMoney,
  MoneyProvider,
  multiplyMoney,
  OrderSummary,
  OrderSummaryHeader,
  OrderSummaryRow,
  OrderSummaryRows,
  OrderSummaryTotal,
  sumMoney,
} from "glowyx-ui";
import type { FoodOrdered } from "./food-order-tracking-data";
import type { FoodTrackingLabels } from "./food-order-tracking-view";

/** What was ordered and what it came to. Folded there is only the number of the dishes and the sum. */
export function FoodOrderedDishes({
  order: { lines, fees = [], total, way, place },
  currency,
  locale,
  labels,
  level,
  isFolded = false,
  className,
}: {
  order: FoodOrdered;
  currency: string;
  locale: string;
  labels: FoodTrackingLabels;
  level: 2 | 3 | 4 | 5;
  isFolded?: boolean;
  className?: string;
}) {
  const dishes = sumMoney(
    lines.map(({ price, quantity }) => multiplyMoney(price, quantity, currency)),
    currency,
  );
  const count = lines.reduce((sum, { quantity }) => sum + quantity, 0);
  return (
    <MoneyProvider currency={currency} locale={locale}>
      <OrderSummary
        // The heading takes its place as soon as the script is there.
        aria-label={labels.order}
        total={total}
        collapsible={isFolded ? "always" : "never"}
        className={className}
        labels={{
          title: labels.order,
          total: labels.total,
          estimatedTotal: labels.total,
          barTotal: labels.folded,
          barEstimatedTotal: labels.folded,
        }}
      >
        <OrderSummaryHeader headingLevel={level}>
          {labels.order}{" "}
          {isFolded && (
            <span className="block font-normal text-muted-foreground text-sm">
              {labels.count(count)}
            </span>
          )}
        </OrderSummaryHeader>
        <ul className="m-0 grid min-w-0 list-none grid-cols-1 gap-3 p-0 text-sm">
          {lines.map(({ id, name, changes, quantity, price }) => (
            <li key={id} className="flex min-w-0 flex-wrap justify-between gap-x-4">
              <div className="min-w-0 flex-[1_1_9rem]">
                {/* A browser writes numbers and prices with rules of its own, which may be newer than your server's. */}
                <p className="m-0 font-medium wrap-anywhere" suppressHydrationWarning>
                  {labels.line(new Intl.NumberFormat(locale).format(quantity), name)}
                </p>
                {changes && (
                  <p className="m-0 text-pretty text-muted-foreground wrap-anywhere">{changes}</p>
                )}
              </div>
              <p className="m-0 ms-auto tabular-nums" suppressHydrationWarning>
                {formatMoney(multiplyMoney(price, quantity, currency), { currency, locale })}
              </p>
            </li>
          ))}
        </ul>
        {fees.length > 0 && (
          <OrderSummaryRows>
            <OrderSummaryRow label={labels.dishes} value={dishes} />
            {fees.map(({ name, amount }) => (
              <OrderSummaryRow key={name} label={name} value={amount} />
            ))}
          </OrderSummaryRows>
        )}
        <OrderSummaryTotal />
        {way === "delivery" && (
          <p className="m-0 text-muted-foreground text-sm wrap-anywhere">
            {labels.goes} <span className="text-foreground">{place}</span>
          </p>
        )}
      </OrderSummary>
    </MoneyProvider>
  );
}
