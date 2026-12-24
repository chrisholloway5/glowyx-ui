"use client";

import {
  Button,
  ProcessStep,
  ProcessStepContent,
  ProcessStepMeta,
  ProcessSteps,
  ProcessStepTitle,
} from "glowyx-ui";
import { useEffect, useState } from "react";

const log = `Reading customers.csv
Row 1 to 213: fine
Row 214: "31.02.2026" is no date`;

export default function ProcessStepsFailed() {
  const [isTrying, setIsTrying] = useState(false);

  useEffect(() => {
    if (!isTrying) return;
    const timer = setTimeout(() => setIsTrying(false), 3000);
    return () => clearTimeout(timer);
  }, [isTrying]);

  return (
    <ProcessSteps label="Import of customers" className="max-w-lg">
      <ProcessStep status="done">
        <ProcessStepTitle>Upload the file</ProcessStepTitle>
        <ProcessStepMeta>2s</ProcessStepMeta>
      </ProcessStep>
      <ProcessStep status={isTrying ? "running" : "error"}>
        <ProcessStepTitle>Check the rows</ProcessStepTitle>
        <ProcessStepMeta>{isTrying ? undefined : "8s"}</ProcessStepMeta>
        <ProcessStepContent>
          <pre className="whitespace-pre-wrap rounded-md bg-muted p-3 font-mono text-xs leading-5">
            {isTrying ? "Reading customers.csv" : log}
          </pre>
          {!isTrying && (
            <Button size="sm" variant="outline" className="mt-3" onClick={() => setIsTrying(true)}>
              Check again
            </Button>
          )}
        </ProcessStepContent>
      </ProcessStep>
      {/* After a failure these are drawn as skipped. */}
      <ProcessStep status="pending">
        <ProcessStepTitle>Add the customers</ProcessStepTitle>
      </ProcessStep>
      <ProcessStep status="pending">
        <ProcessStepTitle>Send the welcome emails</ProcessStepTitle>
      </ProcessStep>
    </ProcessSteps>
  );
}
