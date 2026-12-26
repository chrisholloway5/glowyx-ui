import { formatMoney } from "glowyx-ui";
import { site } from "@/content/site";

/** A sum in cents, as it is written everywhere: "€1,204.50". */
export const moneyText = (cents: number, { round = false } = {}) =>
  formatMoney(cents / 100, {
    currency: site.currency,
    locale: site.locale,
    ...(round && { maximumFractionDigits: 0 }),
  });

export const numberText = (value: number) => value.toLocaleString(site.locale);

/** Figures stand in the letters of a till roll, so that they stand under each other. */
export const Money = ({ cents, className = "" }: { cents: number; className?: string }) => (
  <span className={`whitespace-nowrap font-mono text-[0.94em] tabular-nums ${className}`}>
    {moneyText(cents)}
  </span>
);
