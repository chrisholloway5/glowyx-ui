"use client";

import { Checkbox, createSharedState, Label, useSharedState } from "glowyx-ui";

const done = createSharedState<Record<string, boolean>>({
  "wrap-in-paper": false,
  "add-a-gift-note": false,
  "leave-at-the-door": false,
});

const steps = [
  { id: "wrap-in-paper", text: "Wrap it in paper" },
  { id: "add-a-gift-note", text: "Add a gift note" },
  { id: "leave-at-the-door", text: "Leave it at the door" },
];

function Step({ id, text }: { id: string; text: string }) {
  // Each row reads only its own part, so the other rows aren't drawn again.
  const [checked, setDone] = useSharedState(done, (now) => now[id] === true);

  return (
    <li>
      <Label>
        <Checkbox
          checked={checked}
          onCheckedChange={(next) => setDone((now) => ({ ...now, [id]: next }))}
        />
        {text}
      </Label>
    </li>
  );
}

export default function UseSharedStateSelect() {
  return (
    <div className="w-full max-w-md">
      <p className="mb-3 text-sm">We pack every order by hand. Tick what is done.</p>
      <ul className="flex flex-col gap-2">
        {steps.map((step) => (
          <Step key={step.id} id={step.id} text={step.text} />
        ))}
      </ul>
    </div>
  );
}
