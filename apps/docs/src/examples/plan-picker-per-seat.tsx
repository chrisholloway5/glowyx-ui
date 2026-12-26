"use client";

import { Field, FieldLabel, NumberField, PlanPicker, type PlanPickerOption } from "glowyx-ui";
import { useState } from "react";

const plans: PlanPickerOption[] = [
  {
    id: "team",
    name: "Team",
    description: "Up to 10 people.",
    currency: "EUR",
    unit: "person",
    limit: 10,
    prices: { month: "7.90", year: "79.00" },
    features: [],
    action: { label: "Talk to us", href: "#talk" },
  },
  {
    id: "company",
    name: "Company",
    description: "As many people as you like.",
    currency: "EUR",
    unit: "person",
    prices: { month: "11.90", year: "119.00" },
    features: [],
    action: { label: "Talk to us", href: "#talk" },
  },
  {
    id: "group",
    name: "Group",
    description: "Several companies, one bill.",
    currency: "EUR",
    price: "custom",
    features: [],
    action: { label: "Talk to us", href: "#talk" },
  },
];

export default function PlanPickerPerSeat() {
  const [people, setPeople] = useState<number | null>(8);
  return (
    <div className="flex w-full flex-col gap-5">
      <Field className="w-40">
        <FieldLabel>People</FieldLabel>
        <NumberField value={people} onValueChange={setPeople} min={1} max={500} />
      </Field>
      <PlanPicker plans={plans} quantity={people ?? 1} defaultValue="company" />
    </div>
  );
}
