"use client";

import { useSpring } from "glowyx-ui";
import { useState } from "react";

const days = ["Friday", "Saturday", "Sunday"];

export default function UseSpringBasic() {
  const [chosen, setChosen] = useState(0);
  // In widths of the marker, which is as wide as a button.
  const place = useSpring(chosen * 100, { damping: 0.8 });

  return (
    <div className="relative grid w-full max-w-sm grid-cols-3 rounded-lg border border-border bg-muted p-1">
      <span aria-hidden="true" className="absolute inset-1 grid grid-cols-3">
        <span
          className="relative rounded-md bg-primary forced-colors:bg-[Highlight]"
          style={{ insetInlineStart: `${place}%` }}
        />
      </span>
      {days.map((day, at) => (
        <button
          key={day}
          type="button"
          aria-pressed={at === chosen}
          className={`relative rounded-md py-2 font-medium text-sm focus-visible:outline-2 focus-visible:outline-ring ${
            at === chosen ? "text-primary-foreground" : "text-muted-foreground"
          }`}
          onClick={() => setChosen(at)}
        >
          {day}
        </button>
      ))}
    </div>
  );
}
