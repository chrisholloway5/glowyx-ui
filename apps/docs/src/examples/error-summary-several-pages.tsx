"use client";

import {
  Button,
  ErrorSummary,
  ErrorSummaryList,
  ErrorSummaryTitle,
  Field,
  FieldLabel,
  Input,
} from "glowyx-ui";
import { useState } from "react";

const steps = [
  { name: "business", label: "Name of the business", message: "Enter the registered name" },
  { name: "owners", label: "Number of owners", message: "Enter a number" },
];

export default function ErrorSummarySeveralPages() {
  const [step, setStep] = useState<number | null>(null);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const open = step === null ? undefined : steps[step];

  if (open) {
    return (
      <div className="flex w-full max-w-sm flex-col gap-6">
        <Field name={open.name}>
          <FieldLabel>{open.label}</FieldLabel>
          <Input
            autoFocus
            value={answers[open.name] ?? ""}
            onChange={(event) => setAnswers({ ...answers, [open.name]: event.target.value })}
          />
        </Field>
        <Button className="self-start" onClick={() => setStep(null)}>
          Back to the overview
        </Button>
      </div>
    );
  }

  const missing = steps.filter(({ name }) => !answers[name]);
  return (
    <div className="flex w-full max-w-sm flex-col gap-6">
      <ErrorSummary errors={missing}>
        <ErrorSummaryTitle>Before you can send this</ErrorSummaryTitle>
        <ErrorSummaryList>
          {({ name, label, message }) => (
            // In an app whose steps have addresses, give each error an href and leave this out.
            <Button
              variant="link"
              className="inline-block h-auto whitespace-normal p-0 text-start align-top font-normal text-foreground leading-6 underline"
              onClick={() => setStep(steps.findIndex((each) => each.name === name))}
            >
              {label}: {message}
            </Button>
          )}
        </ErrorSummaryList>
      </ErrorSummary>
      <Button className="self-start" disabled={missing.length > 0}>
        Send the application
      </Button>
    </div>
  );
}
