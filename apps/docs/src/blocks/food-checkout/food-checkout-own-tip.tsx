"use client";

import { CurrencyInput } from "glowyx-ui";

/** The field for a sum that somebody types. It brings what reads the numbers of each language. */
export function FoodOwnTip({
  amount,
  onAmount,
  currency,
  locale,
}: {
  amount: string;
  onAmount: (amount: string) => void;
  currency: string;
  locale: string;
}) {
  return (
    <CurrencyInput
      currency={currency}
      locale={locale}
      min="0"
      value={amount === "0" ? null : amount}
      onValueChange={(next) => onAmount(next ?? "0")}
    />
  );
}
