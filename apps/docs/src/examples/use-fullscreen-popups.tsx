"use client";

import {
  Button,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  useFullscreen,
} from "glowyx-ui";
import { useRef, useState } from "react";

const sizes = [
  { value: "text-lg", label: "Small letters" },
  { value: "text-2xl", label: "Medium letters" },
  { value: "text-4xl", label: "Large letters" },
];

export default function UseFullscreenPopups() {
  const page = useRef<HTMLDivElement>(null);
  const { supported, active, toggle } = useFullscreen(page);
  const [size, setSize] = useState<string | null>("text-lg");

  return (
    <div
      ref={page}
      className="flex w-full max-w-md flex-col gap-5 overflow-y-auto rounded-xl border border-border bg-background p-5"
    >
      <div className="flex flex-wrap items-center gap-2">
        <Select items={sizes} value={size} onValueChange={setSize}>
          <SelectTrigger aria-label="Size of the letters" className="w-44">
            <SelectValue />
          </SelectTrigger>
          {/* Inside the element: what is outside isn't shown while it is over the whole screen. */}
          <SelectContent container={page}>
            {sizes.map(({ value, label }) => (
              <SelectItem key={value} value={value}>
                {label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        {supported && (
          <Button variant="outline" onClick={toggle}>
            {active ? "Leave full screen" : "Full screen"}
          </Button>
        )}
      </div>
      <p className={`max-w-prose ${size ?? ""}`}>
        Good evening, and thank you all for coming out in this weather. The library opened its doors
        a hundred years ago tonight.
      </p>
    </div>
  );
}
