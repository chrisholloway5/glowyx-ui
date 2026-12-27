import { UptimeBar, type UptimeBarItem } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type item from "../content/items/uptime-bar.ts";

const states = ["none", "up", "up", "degraded", "up", "down", "up", "maintenance"] as const;
const items: UptimeBarItem[] = Array.from({ length: 24 }, (_, i) => ({
  id: `${i}`,
  label: `Day ${i + 1}`,
  status: states[i % states.length] ?? "up",
}));

export default function UptimeBarVariant({ variant, size, state }: CombinationOf<typeof item>) {
  return (
    <UptimeBar
      label="Website"
      items={state === "empty" ? [] : items}
      loading={state === "loading"}
      variant={variant}
      size={size}
      locale="en-US"
      className="w-72"
    />
  );
}
