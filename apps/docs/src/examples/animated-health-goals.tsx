"use client";

import {
  AnimatedAppleIcon,
  AnimatedDropletIcon,
  AnimatedDumbbellIcon,
  AnimatedRunningIcon,
  Checkbox,
  Label,
} from "glowyx-ui";
import { useState } from "react";

const goals = [
  { id: "water", name: "Eight glasses of water", Icon: AnimatedDropletIcon },
  { id: "run", name: "Run for 20 minutes", Icon: AnimatedRunningIcon },
  { id: "weights", name: "Three sets with weights", Icon: AnimatedDumbbellIcon },
  { id: "fruit", name: "Two pieces of fruit", Icon: AnimatedAppleIcon },
];

export default function AnimatedHealthGoals() {
  const [done, setDone] = useState<Record<string, boolean>>({ water: true });
  return (
    <ul className="w-full max-w-xs space-y-1">
      {goals.map(({ id, name, Icon }) => (
        <li key={id}>
          <Label className="flex items-center gap-3 rounded-md p-2 hover:bg-muted">
            <Checkbox
              checked={done[id] ?? false}
              onCheckedChange={(checked) => setDone({ ...done, [id]: checked })}
            />
            <span className="min-w-0 flex-1">{name}</span>
            {/* Plays when the goal is ticked off or taken back, and not on hover. */}
            <Icon
              look="duotone"
              trigger="none"
              playKey={done[id]}
              className={done[id] ? "text-success forced-colors:text-inherit" : undefined}
            />
          </Label>
        </li>
      ))}
    </ul>
  );
}
