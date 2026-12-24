"use client";

import { Button, PlusToggleIcon } from "glowyx-ui";
import { useState } from "react";

const goals = [
  { name: "Minus", to: "minus" },
  { name: "Cross", to: "cross" },
  { name: "Tick", to: "check" },
] as const;

export default function PlusToggleIconFrames() {
  const [on, setOn] = useState(true);
  return (
    <div className="flex flex-col items-center gap-6">
      <ul className="flex flex-wrap justify-center gap-x-10 gap-y-4 text-sm">
        {goals.map(({ name, to }) => (
          <li key={to} className="flex flex-col items-center gap-2">
            <span className="flex gap-3">
              <PlusToggleIcon to={to} size={32} on={on} />
              <PlusToggleIcon to={to} framed="circle" size={32} on={on} />
              <PlusToggleIcon to={to} framed="square" size={32} on={on} />
            </span>
            {name}
          </li>
        ))}
      </ul>
      <Button variant="outline" aria-pressed={on} onClick={() => setOn(!on)}>
        Show them turned
      </Button>
    </div>
  );
}
