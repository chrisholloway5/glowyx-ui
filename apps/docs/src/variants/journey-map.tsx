"use client";

import { JourneyMap } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type journeyMap from "../content/items/journey-map.ts";

export default function JourneyMapVariant({
  layout,
  mood,
  size,
  state,
}: CombinationOf<typeof journeyMap>) {
  return (
    <JourneyMap
      stages={
        state === "empty"
          ? []
          : [
              { id: "find", label: "Find", detail: "One evening" },
              { id: "book", label: "Book" },
            ]
      }
      lanes={[
        {
          id: "does",
          label: "Does",
          cells: { find: "Reads reviews", book: "Fills in the form" },
        },
        { id: "problems", label: "Problems", tone: "error", cells: { book: "The form was lost" } },
      ]}
      mood={
        mood === "with"
          ? {
              points: [
                { stage: "find", value: 1 },
                { stage: "book", value: -1 },
              ],
            }
          : undefined
      }
      layout={layout}
      size={size}
      {...(state === "selected" ? { defaultValue: "book" } : {})}
      emptyLabel="No stages yet"
      label="Booking a trip"
      className={layout === "table" ? "w-lg max-w-full" : "w-64"}
    />
  );
}
