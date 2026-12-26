"use client";

import { addDays, DueDate, useToday } from "glowyx-ui";

const tasks = [
  { title: "Send the slides to Mina", days: -2 },
  { title: "Book the train to Bristol", days: 0 },
  { title: "Answer the survey", days: 1 },
  { title: "Renew the domain", days: 5 },
  { title: "Plan the summer party", days: 40 },
];

export default function DueDateList() {
  const today = useToday();
  return (
    <ul className="w-full max-w-md divide-y divide-border">
      {tasks.map(({ title, days }) => (
        <li key={title} className="flex min-h-12 items-center justify-between gap-4 py-2 text-sm">
          <span>{title}</span>
          <DueDate variant="icon" value={today && addDays(today, days)} locale="en-GB" />
        </li>
      ))}
    </ul>
  );
}
