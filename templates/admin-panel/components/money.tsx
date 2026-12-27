import { formatMoney } from "glowyx-ui";
import { site } from "@/content/site";

/** A sum in cents, as it is written everywhere: "€1,204.50". */
export const moneyText = (cents: number, { round = false } = {}) =>
  formatMoney(cents / 100, {
    currency: site.currency,
    locale: site.locale,
    ...(round && { digits: 0 }),
  });

export const numberText = (value: number) => value.toLocaleString(site.locale);

/** A number and what it counts: "1 order", "1,204 orders". */
export const countText = (count: number, one: string, more = `${one}s`) =>
  `${numberText(count)} ${count === 1 ? one : more}`;

/** Figures stand in the letters of a till roll, so that they stand under each other. */
export const Money = ({ cents, className = "" }: { cents: number; className?: string }) => (
  <span className={`whitespace-nowrap font-mono text-[0.94em] tabular-nums ${className}`}>
    {moneyText(cents)}
  </span>
);
