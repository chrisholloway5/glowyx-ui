"use client";

import {
  SetupChecklist,
  SetupChecklistContent,
  SetupChecklistHeader,
  SetupChecklistItem,
} from "glowyx-ui";
import { useState } from "react";

const steps = [
  {
    id: "desk",
    title: "Set up your desk",
    text: "A laptop, a screen and a headset wait for you at the front desk.",
  },
  {
    id: "lunch",
    title: "Have lunch with your team",
    text: "Your team has a table at noon on your first day.",
  },
  {
    id: "handbook",
    title: "Read the handbook",
    text: "The chapters on holidays and on expenses are enough for now.",
  },
  { id: "badge", title: "Pick up your badge" },
];

export default function SetupChecklistByHand() {
  const [done, setDone] = useState(["desk"]);

  return (
    <SetupChecklist className="w-full max-w-md" variant="plain" size="sm" value={done}>
      <SetupChecklistHeader>Your first week</SetupChecklistHeader>
      {steps.map(({ id, title, text }) => (
        <SetupChecklistItem
          key={id}
          id={id}
          title={title}
          onDoneChange={(isDone) =>
            setDone(isDone ? [...done, id] : done.filter((other) => other !== id))
          }
        >
          {text && (
            <SetupChecklistContent>
              <p>{text}</p>
            </SetupChecklistContent>
          )}
        </SetupChecklistItem>
      ))}
    </SetupChecklist>
  );
}
