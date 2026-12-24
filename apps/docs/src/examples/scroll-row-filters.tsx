"use client";

import { ScrollRow, ScrollRowItem, ScrollRowViewport, Toggle } from "glowyx-ui";
import { useState } from "react";

const kinds = [
  "Novels",
  "Poems",
  "Cooking",
  "Travel",
  "History",
  "Gardens",
  "Music",
  "Maps",
  "Crime",
  "For children",
];

export default function ScrollRowFilters() {
  const [chosen, setChosen] = useState<readonly string[]>(["Poems"]);
  return (
    <ScrollRow label="Kinds of books" gap={2} size="sm" className="w-full max-w-sm">
      <ScrollRowViewport>
        {kinds.map((kind) => (
          <ScrollRowItem key={kind}>
            <Toggle
              variant="outline"
              size="sm"
              pressed={chosen.includes(kind)}
              onPressedChange={(pressed) =>
                setChosen((now) => (pressed ? [...now, kind] : now.filter((each) => each !== kind)))
              }
            >
              {kind}
            </Toggle>
          </ScrollRowItem>
        ))}
      </ScrollRowViewport>
    </ScrollRow>
  );
}
