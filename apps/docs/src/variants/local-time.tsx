import { DateSettingsProvider, LocalTime } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type item from "../content/items/local-time.ts";

const cities = ["America/New_York", "Asia/Tokyo"];

export default function LocalTimeVariant({
  zones,
  live,
  showZone,
  size,
}: CombinationOf<typeof item>) {
  return (
    // The reader is in Berlin, so "auto" has no zone to name.
    <DateSettingsProvider timeZone="Europe/Berlin" locale="en-GB">
      <LocalTime
        value="2026-12-24T19:00:00Z"
        now="2026-12-24T19:00:00Z"
        live={live === "on"}
        showZone={showZone}
        size={size}
        zones={zones === "none" ? undefined : cities}
        zonesIn={zones === "list" ? "list" : "tooltip"}
        className={zones === "list" ? "w-56" : undefined}
      />
    </DateSettingsProvider>
  );
}
