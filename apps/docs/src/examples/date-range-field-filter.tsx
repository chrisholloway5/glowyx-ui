"use client";

import { type DateRange, DateRangeField } from "glowyx-ui";
import { CalendarIcon } from "lucide-react";
import { useState } from "react";

const invoices = [
  { id: "INV-1042", date: "2027-03-22", customer: "Harbour Books", amount: "£1,280.00" },
  { id: "INV-1041", date: "2027-03-18", customer: "Lena Fischer", amount: "£64.50" },
  { id: "INV-1040", date: "2027-02-26", customer: "Northside Clinic", amount: "£3,915.00" },
  { id: "INV-1039", date: "2027-02-09", customer: "Harbour Books", amount: "£420.00" },
];

export default function DateRangeFieldFilter() {
  const [range, setRange] = useState<DateRange | null>({ start: "2027-03-01", end: null });
  const shown = invoices.filter(
    ({ date }) => date >= (range?.start ?? "") && date <= (range?.end ?? "9999"),
  );
  return (
    <div className="flex w-full max-w-md flex-col gap-4">
      <DateRangeField
        aria-label="Invoice date"
        locale="en-GB"
        size="sm"
        variant="soft"
        prefix={<CalendarIcon aria-hidden="true" />}
        value={range}
        onValueChange={setRange}
        allowOpen
        clearable
      />
      <p role="status" className="text-muted-foreground text-sm">
        {shown.length === 1 ? "1 invoice" : `${shown.length} invoices`}
      </p>
      <ul className="divide-y divide-border">
        {shown.map(({ id, customer, amount }) => (
          <li key={id} className="flex items-baseline justify-between gap-4 py-2 text-sm">
            <span className="min-w-0">
              {customer} <span className="text-muted-foreground">{id}</span>
            </span>
            <span className="tabular-nums">{amount}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
