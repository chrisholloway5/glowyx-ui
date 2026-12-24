"use client";

import { Button, IconSwap } from "glowyx-ui";
import { MoonIcon, SunIcon } from "lucide-react";
import { useState } from "react";

const effects = [
  { name: "Fade", effect: "fade" },
  { name: "Scale", effect: "scale" },
  { name: "Turn", effect: "turn" },
  { name: "Slide", effect: "slide" },
  { name: "Flip", effect: "flip" },
] as const;

export default function IconSwapBasic() {
  const [time, setTime] = useState<"day" | "night">("day");
  return (
    <div className="flex flex-col items-center gap-6">
      <ul className="flex flex-wrap justify-center gap-x-8 gap-y-4 text-sm">
        {effects.map(({ name, effect }) => (
          <li key={effect} className="flex flex-col items-center gap-2">
            <IconSwap
              icons={{ day: <SunIcon />, night: <MoonIcon /> }}
              value={time}
              effect={effect}
              size={32}
            />
            {name}
          </li>
        ))}
      </ul>
      <Button variant="outline" onClick={() => setTime(time === "day" ? "night" : "day")}>
        Swap them
      </Button>
    </div>
  );
}
