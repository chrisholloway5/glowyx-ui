"use client";

import { HoverHighlight, HoverHighlightItem } from "glowyx-ui";
import { useState } from "react";

const periods = ["Day", "Week", "Month", "Year"];

export default function HoverHighlightUnderline() {
  const [period, setPeriod] = useState("Week");
  return (
    <HoverHighlight variant="underline" value={period}>
      <fieldset aria-label="Period" className="flex gap-2 border-border border-b">
        {periods.map((name) => (
          <HoverHighlightItem
            key={name}
            value={name}
            render={
              <button
                type="button"
                aria-pressed={name === period}
                onClick={() => setPeriod(name)}
                className="cursor-pointer rounded-md px-3 py-2.5 font-medium text-muted-foreground text-sm focus-visible:outline-hidden focus-visible:ring-[3px] focus-visible:ring-ring aria-pressed:text-foreground"
              >
                {name}
              </button>
            }
          />
        ))}
      </fieldset>
    </HoverHighlight>
  );
}
