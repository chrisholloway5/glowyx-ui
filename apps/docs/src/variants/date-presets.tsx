import { DatePresets, dateRangePresets } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type datePresets from "../content/items/date-presets.ts";

const presets = dateRangePresets.filter(({ id }) =>
  ["today", "last-7-days", "this-month"].includes(id),
);

export default function DatePresetsVariant({
  orientation,
  size,
  state,
}: CombinationOf<typeof datePresets>) {
  return (
    <DatePresets
      orientation={orientation}
      size={size}
      presets={presets}
      now="2026-12-24T12:00:00Z"
      timeZone="UTC"
      // On another day than the one drawn first, "Custom" has the mark.
      custom={state === "chosen"}
      defaultValue={state === "chosen" ? { start: "2026-11-02", end: "2026-11-20" } : null}
      disabled={state === "disabled"}
    />
  );
}
