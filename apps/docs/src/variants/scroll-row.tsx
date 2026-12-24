import { ScrollRow, ScrollRowItem, ScrollRowViewport } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type scrollRow from "../content/items/scroll-row.ts";

export default function ScrollRowVariant({ arrows, snap, size }: CombinationOf<typeof scrollRow>) {
  return (
    <div className="w-72 max-w-full px-3">
      <ScrollRow
        label={`Days, ${arrows}, ${snap}, ${size}`}
        arrows={arrows}
        snap={snap}
        size={size}
        headingLevel={3}
        itemWidth={24}
        gap={2}
      >
        <ScrollRowViewport>
          {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((day) => (
            <ScrollRowItem
              key={day}
              className="rounded-md border border-border bg-card p-4 text-center text-sm"
            >
              {day}
            </ScrollRowItem>
          ))}
        </ScrollRowViewport>
      </ScrollRow>
    </div>
  );
}
