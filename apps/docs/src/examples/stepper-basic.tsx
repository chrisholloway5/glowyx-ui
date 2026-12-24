"use client";

import { Button, Stepper } from "glowyx-ui";
import { useState } from "react";

const steps = ["cart", "address", "payment", "review"];
const titles = { cart: "Cart", address: "Address", payment: "Payment", review: "Look over" };

export default function StepperBasic() {
  const [step, setStep] = useState("address");
  const at = steps.indexOf(step);
  return (
    <div className="flex w-full max-w-xl flex-col gap-8">
      <Stepper
        steps={steps}
        titles={titles}
        value={step}
        onValueChange={setStep}
        label="Your order"
      />
      <div className="flex justify-between">
        <Button
          variant="outline"
          disabled={at === 0}
          focusableWhenDisabled
          onClick={() => setStep(steps[at - 1] ?? step)}
        >
          Back
        </Button>
        <Button
          disabled={at === steps.length - 1}
          focusableWhenDisabled
          onClick={() => setStep(steps[at + 1] ?? step)}
        >
          Next
        </Button>
      </div>
    </div>
  );
}
