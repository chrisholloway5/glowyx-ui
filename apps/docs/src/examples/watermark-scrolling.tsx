import { ScrollArea, Watermark } from "glowyx-ui";

const minutes = [
  "The meeting opened at 18:00 with nine members present.",
  "The minutes of the last meeting were approved without changes.",
  "The roof of the boat house leaks at the north side. Two offers are in, a third comes next week.",
  "Members who row in winter ask for a light at the landing stage.",
  "The summer regatta moves to the second weekend of July.",
  "The fee stays as it is. Pupils pay half, as before.",
  "The next meeting is on 9 February, again at 18:00.",
];

export default function WatermarkScrolling() {
  return (
    <ScrollArea
      aria-label="Minutes"
      className="h-56 w-full max-w-md rounded-lg border border-border bg-card"
    >
      <Watermark text="Not approved" className="flex flex-col gap-4 p-6 text-sm leading-relaxed">
        {minutes.map((line) => (
          <p key={line}>{line}</p>
        ))}
      </Watermark>
    </ScrollArea>
  );
}
