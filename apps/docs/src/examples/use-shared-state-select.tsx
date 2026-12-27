"use client";

import { Button, createSharedState, useSharedState } from "glowyx-ui";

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
  // Each row reads only its own part, so the other rows aren't rendered again.
  const [checked, setDone] = useSharedState(done, (now) => now[id] === true);

  return (
    <li className="flex items-center gap-3">
      <Button
        variant="outline"
        size="sm"
        aria-pressed={checked}
        onClick={() => setDone((now) => ({ ...now, [id]: !now[id] }))}
      >
        {checked ? "Done" : "Not yet"}
      </Button>
      <span className={checked ? "text-sm text-muted-foreground line-through" : "text-sm"}>
        {text}
      </span>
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
