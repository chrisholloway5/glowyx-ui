"use client";

import { Button, PlanPicker, type PlanPickerOption } from "glowyx-ui";

const action = { label: "Talk to us", href: "#talk" };
const space = (id: string, name: string, description: string, month: number): PlanPickerOption => ({
  id,
  name,
  description,
  currency: "USD",
  prices: { month, year: month * 10 },
  features: [],
  action,
});

const plans = [
  space("s", "50 GB", "About 12,000 photos.", 2),
  space("m", "200 GB", "About 48,000 photos.", 4),
  space("l", "1 TB", "Photos and a few years of film.", 9),
  space("xl", "5 TB", "The archive of a small studio.", 24),
];

export default function PlanPickerRows() {
  return (
    <form
      className="flex w-full max-w-xl flex-col items-start gap-4"
      onSubmit={(event) => event.preventDefault()}
    >
      <PlanPicker
        layout="rows"
        size="sm"
        name="plan"
        periodName="period"
        plans={plans}
        current={{ plan: "m", period: "month" }}
        disabledPlans={{ s: "You use 86 GB now." }}
      />
      <Button type="submit">Save</Button>
    </form>
  );
}
