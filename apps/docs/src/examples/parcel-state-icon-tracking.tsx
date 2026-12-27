"use client";

import { Button, ParcelStateIcon, type ParcelStateIconProps } from "glowyx-ui";
import { useState } from "react";

type State = NonNullable<ParcelStateIconProps["state"]>;

const words: Record<State, string> = {
  waiting: "We are packing your order",
  packed: "Packed, waiting for the carrier",
  moving: "On its way to you",
  "at-door": "The driver is at your door",
  delivered: "Handed over to you",
  returned: "On its way back to us",
  problem: "Held up at customs",
};
const journey: State[] = ["waiting", "packed", "moving", "at-door", "delivered"];

export default function ParcelStateIconTracking() {
  const [state, setState] = useState<State>("waiting");
  // After a problem or a return it begins again.
  const next = journey[journey.indexOf(state) + 1] ?? "waiting";

  return (
    <div className="flex w-full max-w-sm flex-col gap-5 rounded-xl border border-border bg-card p-5 text-card-foreground">
      <div className="flex items-center gap-4">
        <ParcelStateIcon state={state} size={48} />
        <p role="status" className="min-w-0 font-medium">
          {words[state]}
        </p>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button size="sm" onClick={() => setState(next)}>
          Next step
        </Button>
        <Button size="sm" variant="outline" onClick={() => setState("problem")}>
          Hold it up
        </Button>
        <Button size="sm" variant="outline" onClick={() => setState("returned")}>
          Send it back
        </Button>
      </div>
    </div>
  );
}
