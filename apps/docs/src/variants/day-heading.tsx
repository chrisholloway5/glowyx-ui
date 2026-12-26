import { DayHeading } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type item from "../content/items/day-heading.ts";

export default function DayHeadingVariant({ variant, size, sticky }: CombinationOf<typeof item>) {
  return (
    <div className="w-64 max-w-full">
      <DayHeading
        date="2025-06-02"
        locale="en-GB"
        variant={variant}
        size={size}
        sticky={sticky === "on"}
      />
    </div>
  );
}
