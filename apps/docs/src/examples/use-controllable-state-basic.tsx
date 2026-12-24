"use client";

import { Toggle, useControllableState } from "glowyx-ui";
import { useState } from "react";

interface ScoreProps {
  label: string;
  value?: number | null;
  defaultValue?: number | null;
  onValueChange?: (value: number | null) => void;
}

/** A control of your own. Whoever uses it chooses who holds the value. */
function Score({ label, value, defaultValue = null, onValueChange }: ScoreProps) {
  const [score, setScore] = useControllableState({ value, defaultValue, onValueChange });
  return (
    <fieldset className="flex flex-col gap-2">
      <legend className="mb-2 font-medium text-sm">{label}</legend>
      <div className="flex gap-1">
        {[1, 2, 3, 4, 5].map((step) => (
          <Toggle
            key={step}
            variant="outline"
            pressed={step === score}
            onPressedChange={(pressed) => setScore(pressed ? step : null)}
          >
            {step}
          </Toggle>
        ))}
      </div>
    </fieldset>
  );
}

export default function UseControllableStateBasic() {
  const [service, setService] = useState<number | null>(4);
  return (
    <div className="flex w-full max-w-sm flex-col gap-6">
      <Score label="How was the food?" defaultValue={3} />
      <div className="flex flex-col gap-2">
        <Score label="How was the service?" value={service} onValueChange={setService} />
        <p className="text-muted-foreground text-sm">
          {service === null ? "The page knows of no answer." : `The page knows: ${service} of 5.`}
        </p>
      </div>
    </div>
  );
}
