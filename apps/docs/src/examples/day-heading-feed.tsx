"use client";

import { DayHeading, groupByDay, useDateSettings, useNow } from "glowyx-ui";

const HOUR = 3_600_000;
const money = new Intl.NumberFormat("en-GB", { style: "currency", currency: "GBP" });

const payments = [
  { id: 1, to: "Corner bakery", amount: 6.4, hours: 0 },
  { id: 2, to: "Bus ticket", amount: 2.8, hours: 0 },
  { id: 3, to: "Greengrocer", amount: 18.15, hours: 24 },
  { id: 4, to: "Cinema, two seats", amount: 23, hours: 24 },
  { id: 5, to: "Bicycle repair", amount: 45, hours: 24 * 9 },
];

export default function DayHeadingFeed() {
  // These payments are as old as this page. Yours have a time of their own.
  const opened = useNow({ paused: true });
  const { timeZone } = useDateSettings();
  if (opened === null) return null;
  const days = groupByDay(payments, ({ hours }) => opened - hours * HOUR, { timeZone });
  return (
    <div className="flex w-full max-w-sm flex-col gap-6">
      {days.map(({ date, items }) => (
        <section key={date}>
          <DayHeading date={date} locale="en-GB">
            {money.format(items.reduce((sum, { amount }) => sum + amount, 0))}
          </DayHeading>
          <ul className="mt-2 divide-y divide-border rounded-lg border border-border">
            {items.map(({ id, to, amount }) => (
              <li key={id} className="flex justify-between gap-4 px-3 py-2.5 text-sm">
                <span className="min-w-0">{to}</span>
                <span className="tabular-nums">{money.format(amount)}</span>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
