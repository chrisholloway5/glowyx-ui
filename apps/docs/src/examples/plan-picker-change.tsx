"use client";

import {
  type BillingPeriod,
  Button,
  PlanPicker,
  PlanPickerChange,
  type PlanPickerChangeProps,
  type PlanPickerOption,
} from "glowyx-ui";
import { useEffect, useState } from "react";

const action = { label: "Talk to us", href: "#talk" };

const plans: PlanPickerOption[] = [
  {
    id: "studio",
    name: "Studio",
    description: "For a small team that ships often.",
    currency: "EUR",
    prices: { month: 24, year: 240 },
    features: [{ text: "Unlimited projects" }, { text: "History", value: "30 days" }],
    action,
  },
  {
    id: "agency",
    name: "Agency",
    description: "For many clients at once.",
    currency: "EUR",
    prices: { month: 79, year: 790 },
    features: [
      { text: "Unlimited projects" },
      { text: "History", value: "1 year" },
      { text: "A space for each client" },
    ],
    action,
  },
];

/** What your server would work out from the present plan and the day. */
const answers: Record<string, PlanPickerChangeProps> = {
  "studio month": { startsAt: "2027-02-01", next: { amount: "24.00", date: "2027-02-01" } },
  "studio year": { startsAt: "2027-02-01", next: { amount: "240.00", date: "2027-02-01" } },
  "agency year": {
    startsAt: "now",
    credit: "66.26",
    dueNow: "723.74",
    next: { amount: "790.00", date: "2028-01-06" },
  },
};

export default function PlanPickerChangeExample() {
  const [plan, setPlan] = useState("agency");
  const [period, setPeriod] = useState<BillingPeriod>("month");
  const [answer, setAnswer] = useState<PlanPickerChangeProps>({});
  const choice = `${plan} ${period}`;
  const [answered, setAnswered] = useState(choice);

  useEffect(() => {
    const timer = setTimeout(() => {
      setAnswer(answers[choice] ?? {});
      setAnswered(choice);
    }, 700);
    return () => clearTimeout(timer);
  }, [choice]);

  return (
    <PlanPicker
      plans={plans}
      current={{ plan: "agency", period: "month" }}
      value={plan}
      onValueChange={setPlan}
      period={period}
      onPeriodChange={setPeriod}
      className="max-w-2xl"
    >
      <PlanPickerChange {...answer} loading={answered !== choice}>
        <Button className="self-start" disabled={answered !== choice}>
          Change my plan
        </Button>
      </PlanPickerChange>
    </PlanPicker>
  );
}
