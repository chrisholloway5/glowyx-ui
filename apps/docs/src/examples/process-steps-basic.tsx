"use client";

import {
  Button,
  ProcessStep,
  ProcessStepMeta,
  ProcessSteps,
  ProcessStepsSummary,
  ProcessStepTitle,
} from "glowyx-ui";
import { useEffect, useState } from "react";

const steps = ["Fetch the code", "Install the packages", "Build the site", "Send it out"];

export default function ProcessStepsBasic() {
  const [current, setCurrent] = useState(2);

  // Stands for your server's messages.
  useEffect(() => {
    if (current >= steps.length) return;
    const timer = setTimeout(() => setCurrent(current + 1), 4000);
    return () => clearTimeout(timer);
  }, [current]);

  const durations = ["3s", "24s", "41s", "6s"];
  return (
    <div className="flex w-full max-w-sm flex-col items-start gap-6">
      <ProcessSteps label="Deploy">
        <ProcessStepsSummary />
        {steps.map((step, i) => (
          <ProcessStep
            key={step}
            status={i < current ? "done" : i === current ? "running" : "pending"}
          >
            <ProcessStepTitle>{step}</ProcessStepTitle>
            {i < current && <ProcessStepMeta>{durations[i]}</ProcessStepMeta>}
          </ProcessStep>
        ))}
      </ProcessSteps>
      <Button variant="outline" size="sm" onClick={() => setCurrent(0)}>
        Deploy again
      </Button>
    </div>
  );
}
