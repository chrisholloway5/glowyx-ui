"use client";

import { addDays, Checkbox, DueDate, Label, useToday } from "glowyx-ui";
import { useState } from "react";

const steps = [
  { id: "forms", title: "Hand in the forms", due: -6 },
  { id: "deposit", title: "Pay the deposit", due: -4 },
  { id: "keys", title: "Fetch the keys", due: 0 },
];

export default function DueDateDone() {
  const today = useToday();
  const [done, setDone] = useState<Record<string, number | null>>({ forms: -7, deposit: -2 });
  const day = (days: number) => today && addDays(today, days);
  return (
    <ul className="flex w-full max-w-md flex-col gap-3">
      {steps.map(({ id, title, due }) => {
        const doneOn = done[id] ?? null;
        return (
          <li key={id} className="flex items-center gap-3">
            <Checkbox
              id={id}
              checked={doneOn !== null}
              onCheckedChange={(checked) => setDone({ ...done, [id]: checked ? 0 : null })}
            />
            <Label htmlFor={id}>{title}</Label>
            <DueDate
              size="sm"
              variant="icon"
              className="ms-auto"
              value={day(due)}
              completedAt={doneOn === null ? null : day(doneOn)}
              locale="en-GB"
            />
          </li>
        );
      })}
    </ul>
  );
}
