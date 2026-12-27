import { EventStrip } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type item from "../content/items/event-strip.ts";

const rows = [
  { id: "a", label: "Web", events: [0, 1, 2, 30, 31, 55].map((m) => m * 60_000) },
  { id: "b", label: "Worker", events: [10, 40, 41, 42, 43, 44, 60].map((m) => m * 60_000) },
];

export default function EventStripVariant({ rowHeight, state }: CombinationOf<typeof item>) {
  return (
    <EventStrip
      label="Restarts"
      rows={state === "default" ? rows : []}
      loading={state === "loading"}
      rowHeight={rowHeight}
      locale="en-US"
      className="w-72"
    />
  );
}
