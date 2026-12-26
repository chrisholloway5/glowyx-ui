"use client";

import { type MoneyAmount, MoneyProvider, useMoney } from "glowyx-ui";
import type { ReactNode } from "react";

function Amount({ value }: { value: MoneyAmount }) {
  return <>{useMoney().format(value)}</>;
}

function Range({ low, high }: { low: MoneyAmount; high: MoneyAmount }) {
  // On a page from right to left the two ends would change places without it.
  return <bdi suppressHydrationWarning>{useMoney().formatRange(low, high)}</bdi>;
}

function Offer({
  seller,
  place,
  children,
}: {
  seller: string;
  place: string;
  children: ReactNode;
}) {
  return (
    <li className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 rounded-lg border border-border bg-card p-4 text-card-foreground">
      <span>
        <span className="font-medium">{seller}</span>
        <span className="block text-muted-foreground">{place}</span>
      </span>
      <span className="font-medium tabular-nums" suppressHydrationWarning>
        {children}
      </span>
    </li>
  );
}

export default function UseMoneyTwoCurrencies() {
  return (
    <MoneyProvider currency="GBP" locale="en-GB" trimZeros>
      <ul className="flex w-full max-w-sm flex-col gap-3 text-sm">
        <Offer seller="The Print Room" place="Bristol">
          <Range low={18} high={42} />
        </Offer>
        <MoneyProvider currency="JPY">
          <Offer seller="Paper and Ink" place="Osaka">
            <Amount value={3200} />
          </Offer>
        </MoneyProvider>
      </ul>
    </MoneyProvider>
  );
}
