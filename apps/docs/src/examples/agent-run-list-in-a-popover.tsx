"use client";

import {
  AgentRun,
  AgentRunActions,
  AgentRunList,
  Badge,
  Button,
  EmptyState,
  EmptyStateTitle,
  Popover,
  PopoverContent,
  PopoverTitle,
  PopoverTrigger,
  type RunStatus,
} from "glowyx-ui";
import { useState } from "react";

const start: { id: string; title: string; status: RunStatus; activity: string }[] = [
  { id: "backup", title: "Copy the archive", status: "running", activity: "Year 2019" },
  { id: "tags", title: "Tag the letters", status: "running", activity: "Letter 88 of 140" },
];

export default function AgentRunListInAPopover() {
  const [runs, setRuns] = useState(start);
  return (
    <Popover>
      <PopoverTrigger render={<Button variant="outline" />}>
        <span>In the background</span>
        <Badge>{runs.length}</Badge>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-88 max-w-(--available-width)">
        <PopoverTitle>In the background</PopoverTitle>
        <AgentRunList label="In the background" size="sm" className="mt-3">
          {runs.map((run) => (
            <AgentRun key={run.id} value={run.id} {...run}>
              <AgentRunActions
                onStop={() => {
                  // Your server says when it has stopped. Here that takes a moment.
                  setTimeout(() => setRuns((all) => all.filter(({ id }) => id !== run.id)), 800);
                }}
              />
            </AgentRun>
          ))}
          <EmptyState size="sm">
            <EmptyStateTitle>Nothing runs</EmptyStateTitle>
          </EmptyState>
        </AgentRunList>
      </PopoverContent>
    </Popover>
  );
}
