"use client";

import { Button, useToggle } from "glowyx-ui";
import { CalendarDays, Columns3, List } from "lucide-react";

const looks = {
  list: { name: "List", Icon: List, className: "flex flex-col" },
  board: { name: "Board", Icon: Columns3, className: "grid grid-cols-3" },
  calendar: { name: "Calendar", Icon: CalendarDays, className: "grid grid-cols-3" },
};

const tasks = [
  { title: "Order paint", state: "Done", day: "Mon 4" },
  { title: "Sand the door", state: "Doing", day: "Tue 5" },
  { title: "First coat", state: "To do", day: "Wed 6" },
];

export default function UseToggleCycle() {
  const [view, next] = useToggle(["list", "board", "calendar"]);
  const { name, Icon, className } = looks[view];
  return (
    <div className="flex w-full max-w-sm flex-col items-start gap-3">
      {/* As wide as its longest word, so that it stays put under the pointer. */}
      <Button variant="outline" className="min-w-32 justify-start" onClick={next}>
        <Icon aria-hidden="true" />
        <span>
          <span className="sr-only">View: </span>
          {name}
        </span>
      </Button>
      <ul className={`w-full gap-2 text-sm ${className}`}>
        {tasks.map(({ title, state, day }) => (
          <li
            key={title}
            className={`flex min-w-0 justify-between gap-1 rounded-md border border-border bg-card p-3 text-card-foreground ${
              view === "list" ? "" : "flex-col-reverse justify-end"
            }`}
          >
            <span className="wrap-anywhere">{title}</span>
            <span className="text-muted-foreground">{view === "calendar" ? day : state}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
