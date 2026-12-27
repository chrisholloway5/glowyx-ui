"use client";

import { Button, Price, ProductCompare } from "glowyx-ui";
import { useState } from "react";

const plans = [
  { id: "free", name: "Free", price: "0" },
  { id: "team", name: "Team", price: "12.00" },
  { id: "company", name: "Company", price: "29.00" },
];

const groups = [
  {
    label: "Work",
    rows: [
      { label: "Projects", values: { free: 3, team: 50, company: "As many as you like" } },
      { label: "Guests", values: { free: false, team: true, company: true } },
      { label: "Comments", values: { free: true, team: true, company: true } },
    ],
  },
  {
    label: "Safety",
    rows: [
      { label: "Backups", values: { free: "Weekly", team: "Daily", company: "Every hour" } },
      {
        label: "Sign-in with your own directory",
        values: { free: false, team: false, company: true },
      },
      { label: "Two-step sign-in", values: { free: true, team: true, company: true } },
    ],
  },
  {
    label: "Help",
    defaultOpen: false,
    rows: [
      { label: "By mail", values: { free: true, team: true, company: true } },
      { label: "By phone", values: { free: false, team: false, company: true } },
    ],
  },
];

export default function ProductComparePlans() {
  const [plan, setPlan] = useState("free");
  return (
    <ProductCompare
      label="Our three plans"
      highlight="team"
      density="compact"
      className="max-w-3xl"
      groups={groups}
      items={plans.map(({ id, name, price }) => ({
        id,
        name,
        detail: <Price value={price} period="month" currency="EUR" locale="en-IE" />,
        action: (
          <Button
            size="sm"
            variant={id === "team" ? "default" : "outline"}
            aria-label={id === plan ? undefined : `Choose ${name}`}
            disabled={id === plan}
            onClick={() => setPlan(id)}
          >
            {id === plan ? "Your plan" : "Choose"}
          </Button>
        ),
      }))}
    />
  );
}
