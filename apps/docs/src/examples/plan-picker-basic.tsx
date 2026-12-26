"use client";

import { PlanFeatures, PlanPicker, type PlanPickerOption, PlanPickerPlan } from "glowyx-ui";

const action = { label: "Talk to us", href: "#talk" };

const plans: PlanPickerOption[] = [
  {
    id: "starter",
    name: "Starter",
    description: "For one person and a first project.",
    currency: "EUR",
    price: "free",
    features: [{ text: "3 projects" }, { text: "Help from the community" }],
    action,
  },
  {
    id: "studio",
    name: "Studio",
    description: "For a small team that ships often.",
    currency: "EUR",
    prices: { month: 24, year: 240 },
    features: [{ text: "Unlimited projects" }, { text: "Answers within a day" }],
    action,
  },
  {
    id: "agency",
    name: "Agency",
    description: "For many clients at once.",
    currency: "EUR",
    prices: { month: 79, year: 790 },
    features: [{ text: "Everything in Studio" }, { text: "A space for each client" }],
    action,
  },
];

export default function PlanPickerBasic() {
  return (
    <PlanPicker
      plans={plans}
      defaultValue="studio"
      recommended={{ plan: "studio", reason: "You have more than 3 projects." }}
      renderPlan={(plan) => (
        <PlanPickerPlan plan={plan}>
          <PlanFeatures features={plan.features} />
        </PlanPickerPlan>
      )}
    />
  );
}
