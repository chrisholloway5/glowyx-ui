import { ScrollArea } from "glowyx-ui";

const changes = [
  { day: "18 December", text: "Exports keep the order of your columns." },
  { day: "11 December", text: "Search finds words with accents when you type them without." },
  { day: "2 December", text: "Invoices can be sent in the customer's language." },
  { day: "25 November", text: "The calendar shows public holidays for 40 countries." },
  { day: "14 November", text: "Two people can edit one note at the same time." },
  { day: "6 November", text: "Reports load twice as fast for large teams." },
];

export default function ScrollFadeInAScrollArea() {
  return (
    <ScrollArea
      aria-label="What's new"
      fade="mask"
      scrollbar="hover"
      size="sm"
      className="h-56 w-full max-w-sm rounded-lg border border-border bg-card"
    >
      <ol className="flex flex-col gap-4 p-4 text-sm">
        {changes.map((change) => (
          <li key={change.day}>
            <p className="text-muted-foreground text-xs">{change.day}</p>
            <p>{change.text}</p>
          </li>
        ))}
      </ol>
    </ScrollArea>
  );
}
