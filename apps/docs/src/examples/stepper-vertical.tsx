"use client";

import {
  Button,
  Field,
  FieldLabel,
  Input,
  Stepper,
  StepperContent,
  StepperDescription,
  StepperIndicator,
  StepperItem,
  StepperList,
  StepperTitle,
  StepperTrigger,
} from "glowyx-ui";
import { useState } from "react";
import { flushSync } from "react-dom";

const steps = [
  { value: "bike", title: "Your bike", description: "Make and model", field: "Model" },
  { value: "fault", title: "What is wrong", description: "In a few words", field: "Fault" },
  { value: "day", title: "When you bring it", description: "We open at eight", field: "Day" },
];

export default function StepperVertical() {
  const [step, setStep] = useState("bike");

  /** The button goes away with its step, so the focus goes on to the field of the next one. */
  const goOn = (to: string) => {
    flushSync(() => setStep(to));
    document.getElementsByName(to)[0]?.focus();
  };

  return (
    <Stepper
      steps={steps.map(({ value }) => value)}
      value={step}
      onValueChange={setStep}
      orientation="vertical"
      linear
      label="Book a repair"
      className="max-w-sm"
    >
      <StepperList>
        {steps.map(({ value, title, description, field }, i) => (
          <StepperItem key={value} value={value}>
            <StepperTrigger>
              <StepperIndicator />
              <StepperTitle>{title}</StepperTitle>
              <StepperDescription>{description}</StepperDescription>
            </StepperTrigger>
            <StepperContent keepMounted>
              <form
                className="flex flex-col items-start gap-4"
                onSubmit={(event) => {
                  event.preventDefault();
                  goOn(steps[i + 1]?.value ?? value);
                }}
              >
                <Field className="w-full">
                  <FieldLabel>{field}</FieldLabel>
                  <Input name={value} />
                </Field>
                <Button type="submit" size="sm">
                  {i < steps.length - 1 ? "Next" : "Book"}
                </Button>
              </form>
            </StepperContent>
          </StepperItem>
        ))}
      </StepperList>
    </Stepper>
  );
}
