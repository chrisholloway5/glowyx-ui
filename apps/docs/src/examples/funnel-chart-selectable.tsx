"use client";

import { FunnelChart } from "glowyx-ui";
import { useState } from "react";

const steps = [
  { step: "Trial started", people: 860, tip: "Most trials start on a Monday." },
  { step: "Data imported", people: 410, tip: "People without a file at hand stop here." },
  { step: "Report shared", people: 265, tip: "Whoever shares a report mostly stays." },
  { step: "Plan chosen", people: 148, tip: "Two in three choose the yearly plan." },
];

export default function FunnelChartSelectable() {
  const [step, setStep] = useState<string | null>("Data imported");
  const picked = steps.find((each) => each.step === step);

  return (
    <div className="flex w-full max-w-xl flex-col gap-4">
      <FunnelChart
        data={steps}
        index="step"
        series={{ key: "people", label: "Teams" }}
        shape="steps"
        rate="both"
        value={step}
        onValueChange={setStep}
        label="From trial to plan"
        locale="en-US"
      />
      <p aria-live="polite" className="text-muted-foreground text-sm">
        {picked ? picked.tip : "Choose a step to read what we know of it."}
      </p>
    </div>
  );
}
