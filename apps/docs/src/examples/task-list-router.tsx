"use client";

import { TaskList, TaskListItem, type TaskListStatus } from "glowyx-ui";
import { type ComponentProps, useState } from "react";

const parts: { to: string; title: string; status: TaskListStatus }[] = [
  { to: "/move/address", title: "New address", status: "done" },
  { to: "/move/people", title: "Who moves with you", status: "started" },
  { to: "/move/day", title: "Day of the move", status: "todo" },
];

/** Stands in for your router's link, which changes the page without loading it again. */
function RouterLink({
  to,
  onGo,
  ...props
}: ComponentProps<"a"> & { to: string; onGo: (to: string) => void }) {
  return (
    <a
      {...props}
      href={to}
      onClick={(event) => {
        props.onClick?.(event);
        event.preventDefault();
        onGo(to);
      }}
    />
  );
}

export default function TaskListRouter() {
  const [path, setPath] = useState("/move");

  return (
    <div className="flex w-full max-w-md flex-col gap-3">
      <TaskList size="sm" variant="cards">
        {parts.map(({ to, title, status }) => (
          <TaskListItem
            key={to}
            title={title}
            status={status}
            render={<RouterLink to={to} onGo={setPath} />}
          />
        ))}
      </TaskList>
      <p aria-live="polite" className="text-muted-foreground text-sm">
        You are in {path}
      </p>
    </div>
  );
}
