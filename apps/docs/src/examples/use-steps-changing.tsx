"use client";

import { Button, Checkbox, Label, useSteps } from "glowyx-ui";
import { useId, useState } from "react";

const titles = { basket: "Basket", address: "Address", payment: "Payment", review: "Review" };
type Step = keyof typeof titles;

export default function UseStepsChanging() {
  const id = useId();
  const [pickUp, setPickUp] = useState(false);
  const all: Step[] = ["basket", "address", "payment", "review"];
  // Somebody who collects the order is never asked for an address, also when that is where they are.
  const steps = pickUp ? all.filter((step) => step !== "address") : all;
  const { value, status, canGoTo, goTo, next, isLast } = useSteps({ steps, linear: true });
  return (
    <div className="flex w-full max-w-md flex-col gap-4 rounded-lg border border-border p-5 text-sm">
      <div className="flex items-center gap-2">
        <Checkbox id={id} checked={pickUp} onCheckedChange={setPickUp} />
        <Label htmlFor={id}>I'll pick it up in the shop</Label>
      </div>
      <ol className="flex flex-wrap gap-2">
        {steps.map((step) => (
          <li key={step}>
            <Button
              size="sm"
              variant={status(step) === "current" ? "default" : "outline"}
              aria-current={status(step) === "current" ? "step" : undefined}
              disabled={!canGoTo(step)}
              focusableWhenDisabled
              onClick={() => goTo(step)}
            >
              {titles[step]}
            </Button>
          </li>
        ))}
      </ol>
      <p aria-live="polite">You are at: {value && titles[value]}</p>
      <Button className="self-start" disabled={isLast} focusableWhenDisabled onClick={next}>
        Continue
      </Button>
    </div>
  );
}
