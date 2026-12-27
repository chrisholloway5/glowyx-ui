"use client";

import {
  formatMoney,
  Link,
  multiplyMoney,
  OrderSummary,
  OrderSummaryHeader,
  OrderSummaryRow,
  OrderSummaryRows,
  OrderSummaryTotal,
} from "glowyx-ui";
import type { ReactNode } from "react";
import type { FoodCheckoutLabels } from "./food-checkout-desk";
import type { FoodLine, FoodSums } from "./food-checkout-sums";

/** The dishes with what was changed, and the way back to the menu. */
export function FoodDishes({
  lines,
  menuHref,
  currency,
  locale,
  labels,
}: {
  lines: readonly FoodLine[];
  menuHref: string;
  currency: string;
  locale: string;
  labels: FoodCheckoutLabels;
}) {
  return (
    <div className="grid min-w-0 grid-cols-1 gap-3 text-sm">
      {lines.length === 0 && <p className="m-0">{labels.nothing}</p>}
      <ul className="m-0 grid min-w-0 list-none grid-cols-1 gap-3 p-0 empty:hidden">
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
      <p className="m-0">
        <Link href={menuHref}>{lines.length === 0 ? labels.toMenu : labels.edit}</Link>
      </p>
    </div>
  );
}

/** What the order comes to: each fee with its reason. Folded it shows the dishes alone. */
export function FoodSummary({
  sums,
  currency,
  locale,
  labels,
  level,
  isFolded = false,
  className,
  children,
}: {
  sums: FoodSums;
  currency: string;
  locale: string;
  labels: FoodCheckoutLabels;
  level: 2 | 3 | 4 | 5 | 6;
  isFolded?: boolean;
  className?: string;
  children: ReactNode;
}) {
  return (
    <OrderSummary
      // The heading takes its place as soon as the script is there.
      aria-label={isFolded ? labels.order : labels.sums}
      total={sums.total}
      variant={isFolded ? "card" : "plain"}
      collapsible={isFolded ? "always" : "never"}
      className={className}
      labels={{
        title: labels.order,
        total: labels.total,
        estimatedTotal: labels.total,
        barTotal: labels.folded,
        barEstimatedTotal: labels.folded,
        free: labels.free,
      }}
    >
      <OrderSummaryHeader headingLevel={level}>
        {isFolded ? (
          <>
            {labels.order}{" "}
            <span className="block font-normal text-muted-foreground text-sm">
              {labels.count(sums.count)}
            </span>
          </>
        ) : (
          <>
            {/* Without the room for a column the dishes stand folded at the top, and here only the sums. */}
            <span className="@5xl/section:hidden">{labels.sums}</span>
            <span className="hidden @5xl/section:inline">{labels.order}</span>
          </>
        )}
      </OrderSummaryHeader>
      {children}
      {!isFolded && (
        <>
          <OrderSummaryRows>
            <OrderSummaryRow label={labels.dishes} value={sums.dishes} />
            {sums.fees.map(({ id, name, amount, reason, freeFrom, isFree }) => (
              <OrderSummaryRow
                key={id}
                label={
                  <>
                    {name}
                    <span className="block text-pretty text-xs" suppressHydrationWarning>
                      {isFree && freeFrom
                        ? labels.freeFrom(formatMoney(freeFrom, { currency, locale }))
                        : reason}
                    </span>
                  </>
                }
                value={isFree ? "0" : amount}
                free
              />
            ))}
            {Number(sums.tip) > 0 && <OrderSummaryRow label={labels.tipRow} value={sums.tip} />}
          </OrderSummaryRows>
          <OrderSummaryTotal />
        </>
      )}
    </OrderSummary>
  );
}
