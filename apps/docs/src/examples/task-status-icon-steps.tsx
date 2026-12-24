"use client";

import { Button, TaskStatusIcon } from "glowyx-ui";
import { useEffect, useState } from "react";

const steps = ["Install packages", "Run the tests", "Build the site", "Publish it"];
const words = { idle: "Waiting", pending: "Running", success: "Done", error: "Failed" };

export default function TaskStatusIconSteps() {
  // The tests failed the last time, so the steps after them never ran.
  const [step, setStep] = useState(1);
  const [failed, setFailed] = useState(true);
  const running = !failed && step < steps.length;

  useEffect(() => {
    if (!running) return;
    const timer = setTimeout(() => setStep(step + 1), 1400);
    return () => clearTimeout(timer);
  }, [running, step]);

  const stateOf = (index: number) => {
    if (index < step) return "success";
    if (index > step) return "idle";
    return failed ? "error" : "pending";
  };

  return (
    <div className="flex w-full max-w-sm flex-col gap-4">
      <ol className="flex flex-col gap-3 rounded-lg border border-border bg-card p-4 text-sm">
        {steps.map((name, index) => {
          const state = stateOf(index);
          return (
            <li key={name} className="flex items-center gap-3">
              <TaskStatusIcon state={state} idle="dashed" />
              <span className="min-w-0 flex-1">{name}</span>
              <span className="text-muted-foreground">{words[state]}</span>
            </li>
          );
        })}
      </ol>
      <Button
        variant="outline"
        className="self-start"
        loading={running}
        onClick={() => {
          setFailed(false);
          setStep(failed ? step : 0);
        }}
      >
        {failed ? "Try again" : "Deploy again"}
      </Button>
      <p role="status" className="sr-only">
        {!failed && !running ? "The site is published" : ""}
      </p>
    </div>
  );
}
