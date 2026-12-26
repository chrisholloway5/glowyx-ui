"use client";

import { Button, Field, FieldLabel, Input, ViewSwap, ViewSwapPanel } from "glowyx-ui";
import { useState } from "react";

const steps = ["you", "bike", "day"];

export default function ViewSwapSteps() {
  const [at, setAt] = useState(0);
  return (
    <div className="w-full max-w-sm">
      <p role="status" className="text-muted-foreground text-sm">
        Step {at + 1} of {steps.length}
      </p>
      <ViewSwap value={steps[at] ?? "you"} className="mt-2">
        <ViewSwapPanel value="you" keepMounted>
          <h3 className="font-semibold text-xl">Who brings the bicycle?</h3>
          <div className="mt-4 grid gap-4 pb-1">
            <Field name="name">
              <FieldLabel>Name</FieldLabel>
              <Input autoComplete="name" />
            </Field>
            <Field name="phone">
              <FieldLabel>Telephone</FieldLabel>
              <Input type="tel" autoComplete="tel" />
            </Field>
          </div>
        </ViewSwapPanel>
        <ViewSwapPanel value="bike" keepMounted>
          <h3 className="font-semibold text-xl">What is wrong with it?</h3>
          <div className="mt-4 grid gap-4 pb-1">
            <Field name="fault">
              <FieldLabel>In a few words</FieldLabel>
              <Input placeholder="The chain jumps in third gear" />
            </Field>
          </div>
        </ViewSwapPanel>
        <ViewSwapPanel value="day">
          <h3 className="font-semibold text-xl">Bring it on Tuesday</h3>
          <p className="mt-4 text-muted-foreground">
            We open at eight. If it is a small thing you can wait for it, and there is coffee. For
            anything larger we ring you before we order a part.
          </p>
        </ViewSwapPanel>
      </ViewSwap>
      <div className="mt-6 flex justify-between">
        <Button
          variant="outline"
          disabled={at === 0}
          focusableWhenDisabled
          onClick={() => setAt(at - 1)}
        >
          Back
        </Button>
        <Button
          disabled={at === steps.length - 1}
          focusableWhenDisabled
          onClick={() => setAt(at + 1)}
        >
          Next
        </Button>
      </div>
    </div>
  );
}
