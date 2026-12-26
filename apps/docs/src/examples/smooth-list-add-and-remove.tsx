"use client";

import { Button, Checkbox, SmoothList, SmoothListItem } from "glowyx-ui";
import { useState } from "react";

const tasks = [
  { id: "water", name: "Water the tomatoes" },
  { id: "bike", name: "Fetch the bicycle from the repair shop" },
  { id: "bread", name: "Buy bread and two lemons" },
  { id: "call", name: "Call Aunt Ines" },
];

export default function SmoothListAddAndRemove() {
  const [done, setDone] = useState<string[]>([]);
  const open = tasks.filter(({ id }) => !done.includes(id));

  return (
    <div className="flex min-h-64 w-full max-w-sm flex-col items-start gap-4">
      <SmoothList
        aria-label="Today"
        className="flex w-full flex-col gap-1"
        empty={<li className="p-2 text-muted-foreground text-sm">All done for today.</li>}
      >
        {open.map(({ id, name }) => (
          <SmoothListItem key={id}>
            <label className="flex items-center gap-3 rounded-lg p-2 text-sm hover:bg-muted">
              <Checkbox onCheckedChange={() => setDone([...done, id])} />
              {name}
            </label>
          </SmoothListItem>
        ))}
      </SmoothList>
      <Button
        size="sm"
        variant="outline"
        disabled={done.length === 0}
        onClick={() => setDone(done.slice(0, -1))}
      >
        Bring back the last one
      </Button>
    </div>
  );
}
