"use client";

import { PeriodStepper, Stat, StatChange, StatLabel, StatValue, shiftPeriod } from "glowyx-ui";
import { useState } from "react";

/** The sales of 2026, month by month. */
const sales = [314, 299, 342, 361, 353, 387, 372, 339, 416, 430, 478, 523];
const salesIn = (month: string) => (sales[Number(month.slice(5)) - 1] ?? 0) * 100;

export default function PeriodStepperMonth() {
  const [month, setMonth] = useState("2026-11");
  const before = month === "2026-01" ? null : salesIn(shiftPeriod(month, -1));
  return (
    <div className="flex w-full max-w-sm flex-col gap-3">
      <PeriodStepper
        locale="en-GB"
        min="2026-01"
        max="2026-12"
        value={month}
        onValueChange={setMonth}
      />
      <Stat surface="card">
        <StatLabel>Sales</StatLabel>
        <StatValue
          value={salesIn(month)}
          locale="en-GB"
          format={{ style: "currency", currency: "EUR", maximumFractionDigits: 0 }}
        />
        {before !== null && (
          <StatChange value={salesIn(month) / before - 1} from="from the month before" />
        )}
      </Stat>
    </div>
  );
}
