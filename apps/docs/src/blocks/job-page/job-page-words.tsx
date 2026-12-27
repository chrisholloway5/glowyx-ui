import { formatDate, formatMoney, formatMoneyRange } from "glowyx-ui";
import type { ReactNode } from "react";
import type { Job, labels as ourLabels } from "./job-page-data";

/** Puts what stands in curly brackets into a sentence. */
export const fill = (sentence: string, values: Readonly<Record<string, string>>) =>
  sentence.replace(/\{(\w+)\}/g, (whole, name: string) => values[name] ?? whole);

/** The same with something that is no text, such as a link. */
export function Filled({
  sentence,
  name,
  children,
}: {
  sentence: string;
  name: string;
  children: ReactNode;
}) {
  const [before, ...after] = sentence.split(`{${name}}`);
  return (
    <>
      {before}
      {after.length > 0 && children}
      {after.join("")}
    </>
  );
}

/** "Thursday, January 31, 2030", in the order of the language. */
export const dayOf = (day: string, locale: string) =>
  formatDate(day, { locale, dateStyle: "full" });

/** "€2,900 – €3,300 a month, before tax", or `null` where nothing is said. */
export function payOf(pay: Job["pay"], labels: typeof ourLabels, locale: string): string | null {
  if (!pay) return null;
  const { min, max, currency } = pay;
  const per = { hour: labels.perHour, month: labels.perMonth, year: labels.perYear }[pay.per];
  const style = { currency, locale, trimZeros: true };
  if (max === undefined) return fill(labels.payFrom, { pay: formatMoney(min, style), per });
  return fill(labels.payLine, { pay: formatMoneyRange(min, max, style), per });
}
