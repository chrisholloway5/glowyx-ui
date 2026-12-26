"use client";

import { Button, TaskList, TaskListItem } from "glowyx-ui";
import { useState } from "react";

export default function TaskListBlocked() {
  const [isPlanned, setPlanned] = useState(false);

  return (
    <div className="flex w-full max-w-xl flex-col items-start gap-4">
      <TaskList numbered>
        <TaskListItem title="Your plan" href="#plan" status={isPlanned ? "done" : "started"} />
        <TaskListItem
          title="Costs of the plan"
          href="#costs"
          status={isPlanned ? "todo" : "blocked"}
          reason={!isPlanned && "Finish Your plan first"}
        />
        <TaskListItem
          title="Read it over and send it"
          href="#send"
          status="blocked"
          reason="When all parts are done"
        />
      </TaskList>
      <Button variant="outline" size="sm" onClick={() => setPlanned(!isPlanned)}>
        {isPlanned ? "Open the plan again" : "Finish the plan"}
      </Button>
    </div>
  );
}
