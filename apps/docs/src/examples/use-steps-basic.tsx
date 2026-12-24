"use client";

import { Button, useSteps } from "glowyx-ui";

const titles = {
  address: "Where should it go?",
  delivery: "When should it come?",
  payment: "How do you want to pay?",
  review: "Is everything right?",
};
const steps = Object.keys(titles) as (keyof typeof titles)[];

export default function UseStepsBasic() {
  const { value, index, count, isFirst, isLast, next, previous } = useSteps({ steps });
  return (
    <div className="flex w-full max-w-sm flex-col gap-4 rounded-lg border border-border p-5">
      <div aria-live="polite">
        <p className="text-muted-foreground text-sm">
          Step {index + 1} of {count}
        </p>
        <p className="mt-1 font-medium">{value && titles[value]}</p>
      </div>
      <div className="flex flex-wrap justify-between gap-2">
        {/* focusableWhenDisabled: at either end the button would else drop the focus. */}
        <Button variant="outline" disabled={isFirst} focusableWhenDisabled onClick={previous}>
          Back
        </Button>
        <Button disabled={isLast} focusableWhenDisabled onClick={next}>
          Next
        </Button>
      </div>
    </div>
  );
}
