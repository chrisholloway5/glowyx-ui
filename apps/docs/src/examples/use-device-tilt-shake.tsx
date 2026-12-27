"use client";

import { Button, useDeviceTilt } from "glowyx-ui";
import { XIcon } from "lucide-react";
import { useState } from "react";

const all = ["Milk", "Eggs", "Bread", "Apples"];

export default function UseDeviceTiltShake() {
  const [gone, setGone] = useState<string[]>([]);
  const undo = () => setGone((names) => names.slice(0, -1));
  const { status, start } = useDeviceTilt({ onShake: undo });

  return (
    <div className="flex w-full max-w-xs flex-col gap-3">
      <ul aria-label="Shopping" className="flex flex-col gap-2">
        {all
          .filter((name) => !gone.includes(name))
          .map((name) => (
            <li
              key={name}
              className="flex items-center justify-between rounded-lg border border-border bg-card py-1 pr-1 pl-3 text-sm"
            >
              {name}
              <Button
                variant="ghost"
                size="icon"
                aria-label={`Take ${name} off`}
                onClick={() => setGone([...gone, name])}
              >
                <XIcon />
              </Button>
            </li>
          ))}
      </ul>
      <div className="flex gap-2">
        <Button variant="outline" disabled={gone.length === 0} onClick={undo}>
          Undo
        </Button>
        {status !== "on" && status !== "unavailable" && (
          <Button variant="ghost" onClick={start}>
            Undo with a shake, too
          </Button>
        )}
      </div>
      <p role="status" className="min-h-5 text-muted-foreground text-sm">
        {status === "on" && "Shake your phone to bring back the last one."}
        {status === "refused" && "Your phone may not tell this page that it is shaken."}
        {status === "unavailable" && "There is no sensor here, so use the button."}
      </p>
    </div>
  );
}
