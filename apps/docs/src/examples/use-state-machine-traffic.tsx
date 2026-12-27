"use client";

import { Button, useStateMachine } from "glowyx-ui";
import { Footprints, Hand } from "lucide-react";

const words = {
  stop: "Wait. The cars have green.",
  soon: "Wait. The cars are stopping.",
  walk: "Walk now.",
  hurry: "Finish crossing.",
};

export default function UseStateMachineTraffic() {
  const { state, send, can } = useStateMachine({
    initial: "stop",
    states: {
      stop: { on: { ASK: "soon" } },
      // Asked twice, it comes no sooner: there is no ASK here.
      soon: { after: { 2000: "walk" } },
      walk: { after: { 5000: "hurry" } },
      hurry: { on: { ASK: "walk" }, after: { 3000: "stop" } },
    },
  });
  const walks = state === "walk" || state === "hurry";
  const Sign = walks ? Footprints : Hand;

  return (
    <div className="flex w-full max-w-xs flex-col items-center gap-4 text-center">
      <span
        aria-hidden="true"
        className={`grid size-20 place-items-center rounded-full border-4 ${walks ? "border-success text-success" : "border-destructive text-destructive"}`}
      >
        <Sign className="size-10" />
      </span>
      <p role="status" className="text-sm">
        {words[state]}
      </p>
      <Button
        variant="outline"
        disabled={!can("ASK")}
        focusableWhenDisabled
        onClick={() => send("ASK")}
      >
        I want to cross
      </Button>
    </div>
  );
}
