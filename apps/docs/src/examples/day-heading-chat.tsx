"use client";

import { addDays, DayHeading, useToday } from "glowyx-ui";

const messages = [
  { daysAgo: 1, from: "Ines", text: "The boxes are packed. Who has the van?" },
  { daysAgo: 1, from: "Theo", text: "Me. I'll be there at eight." },
  { daysAgo: 0, from: "Ines", text: "Coffee is on. Second floor, left." },
];

export default function DayHeadingChat() {
  const today = useToday();
  if (!today) return null;
  return (
    <div className="flex w-full max-w-sm flex-col gap-3 text-sm">
      {messages.map(({ daysAgo, from, text }, i) => (
        <div key={text} className="flex flex-col gap-3">
          {messages[i - 1]?.daysAgo !== daysAgo && (
            <DayHeading date={addDays(today, -daysAgo)} locale="en-GB" variant="line" size="sm" />
          )}
          <p className="w-fit max-w-[85%] rounded-xl bg-muted px-3.5 py-2">
            <span className="block text-muted-foreground text-xs">{from}</span>
            {text}
          </p>
        </div>
      ))}
    </div>
  );
}
