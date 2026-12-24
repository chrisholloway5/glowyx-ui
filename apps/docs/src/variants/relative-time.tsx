import { RelativeTime } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type relativeTime from "../content/items/relative-time.ts";

export default function RelativeTimeVariant({
  unitStyle,
  tone,
  tooltip,
}: CombinationOf<typeof relativeTime>) {
  return (
    <RelativeTime
      value="2025-06-02T09:30:00Z"
      now="2026-12-24T12:00:00Z"
      format="always"
      unitStyle={unitStyle}
      tone={tone}
      tooltip={tooltip === "on"}
      className="text-sm"
    />
  );
}
