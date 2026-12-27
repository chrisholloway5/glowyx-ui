import { LiveTimeWindow } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type entry from "../content/items/live-time-window.ts";

const held = {
  from: Date.parse("2026-12-24T09:00:00Z"),
  to: Date.parse("2026-12-24T10:00:00Z"),
};

export default function LiveTimeWindowVariant({
  size,
  variant,
  state,
}: CombinationOf<typeof entry>) {
  return (
    <LiveTimeWindow
      size={size}
      variant={variant}
      value={state === "held" ? held : { last: 900 }}
      disabled={state === "disabled"}
      locale="en-US"
      timeZone="UTC"
    />
  );
}
