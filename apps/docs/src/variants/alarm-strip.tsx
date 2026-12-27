import { AlarmStrip } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type entry from "../content/items/alarm-strip.ts";

export default function AlarmStripVariant({ size }: CombinationOf<typeof entry>) {
  return (
    <AlarmStrip
      size={size}
      sticky={false}
      className="w-full max-w-72"
      alarms={[{ id: "1", title: "Pump 3 stopped", severity: "critical", since: 0 }]}
      timeZone="UTC"
    />
  );
}
