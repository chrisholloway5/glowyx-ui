"use client";

import { Button, OverflowList, Toggle } from "glowyx-ui";
import { useState } from "react";

const cuisines = [
  "Georgian",
  "Peruvian",
  "Vegetarian",
  "Fish",
  "Bakery",
  "Ethiopian",
  "Open late",
  "With a garden",
  "Tasting menu",
  "Lebanese",
  "Korean",
  "Breakfast",
];

export default function OverflowListTwoRows() {
  const [chosen, setChosen] = useState<readonly string[]>(["Fish"]);
  const [all, setAll] = useState(false);
  return (
    <div className="flex w-full max-w-md flex-col items-start gap-2">
      <OverflowList
        items={cuisines}
        maxRows={all ? Number.POSITIVE_INFINITY : 2}
        // What is chosen stays in view.
        getPriority={(cuisine) => (chosen.includes(cuisine) ? 1 : 0)}
        role="group"
        aria-label="Restaurants"
        more={(hidden) => (
          <Button variant="ghost" size="sm" onClick={() => setAll(true)}>
            {hidden.length} more
          </Button>
        )}
      >
        {(cuisine) => (
          <Toggle
            variant="outline"
            size="sm"
            pressed={chosen.includes(cuisine)}
            onPressedChange={(pressed) =>
              setChosen((now) =>
                pressed ? [...now, cuisine] : now.filter((other) => other !== cuisine),
              )
            }
          >
            {cuisine}
          </Toggle>
        )}
      </OverflowList>
      {all && (
        <Button variant="ghost" size="sm" onClick={() => setAll(false)}>
          Show fewer
        </Button>
      )}
    </div>
  );
}
