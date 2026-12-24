import { IconButton, PulseRing } from "glowyx-ui";
import { Bell } from "lucide-react";
import type { CombinationOf } from "../content/item.ts";
import type pulseRing from "../content/items/pulse-ring.ts";

export default function PulseRingVariant({ distance, state }: CombinationOf<typeof pulseRing>) {
  return (
    <div className="p-5">
      <PulseRing distance={distance} paused={state === "still"}>
        <IconButton label="2 new messages" variant="outline">
          <Bell />
        </IconButton>
      </PulseRing>
    </div>
  );
}
