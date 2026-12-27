"use client";

import { Button, SegmentedControl, SegmentedControlItem, useTaskQueue } from "glowyx-ui";
import { useState } from "react";

const rooms = ["Attic", "Cellar", "Kitchen", "Office", "Studio", "Workshop"];

export default function UseTaskQueueThreeAtOnce() {
  const [atOnce, setAtOnce] = useState("3");
  const [said, setSaid] = useState("");
  const { add, tasks, running } = useTaskQueue(
    async (room: string) => {
      await new Promise((resolve) => setTimeout(resolve, 900));
      return room;
    },
    {
      atOnce: Number(atOnce),
      getId: (room) => room,
      onDone: () => setSaid("All rooms are checked"),
    },
  );
  const check = () => {
    setSaid("");
    add(rooms);
  };

  return (
    <div className="flex w-full max-w-sm flex-col items-start gap-3">
      <SegmentedControl aria-label="At once" value={atOnce} onValueChange={setAtOnce}>
        <SegmentedControlItem value="1">One at a time</SegmentedControlItem>
        <SegmentedControlItem value="3">Three at a time</SegmentedControlItem>
      </SegmentedControl>
      <Button onClick={check}>Check the rooms</Button>
      <p role="status" className="min-h-5 text-sm">
        {running ? "Checking" : said}
      </p>
      <ul className="flex flex-col gap-1 text-sm">
        {tasks.map((task) => (
          <li key={task.id}>
            {task.job}: {task.status === "done" ? "checked" : task.status}
          </li>
        ))}
      </ul>
    </div>
  );
}
