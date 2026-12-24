import { ScrollArea } from "glowyx-ui";

const events = [
  { status: "Out for delivery", when: "Today, 08:14", place: "Leeds" },
  { status: "Arrived at the local depot", when: "Today, 05:40", place: "Leeds" },
  { status: "Left the sorting centre", when: "Yesterday, 22:05", place: "Doncaster" },
  { status: "Sorted for the north", when: "Yesterday, 19:32", place: "Doncaster" },
  { status: "Reached the sorting centre", when: "Yesterday, 14:50", place: "Doncaster" },
  { status: "Collected from the seller", when: "Monday, 16:20", place: "Bristol" },
  { status: "Label printed", when: "Monday, 11:03", place: "Bristol" },
  { status: "Order received", when: "Monday, 09:47", place: "Bristol" },
];

export default function ScrollAreaBasic() {
  return (
    <ScrollArea
      aria-label="Tracking"
      className="h-64 w-full max-w-sm rounded-md border border-border"
    >
      <div className="flex flex-col gap-4 p-4">
        <p className="font-medium text-sm">Tracking for order #5306</p>
        <ol className="flex flex-col gap-4">
          {events.map((event) => (
            <li key={event.when} className="flex flex-col gap-0.5">
              <span className="font-medium text-sm">{event.status}</span>
              <span className="text-muted-foreground text-xs">
                {event.when}, {event.place}
              </span>
            </li>
          ))}
        </ol>
      </div>
    </ScrollArea>
  );
}
