import { OnDuty } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type entry from "../content/items/on-duty.ts";

export default function OnDutyVariant({ size, variant }: CombinationOf<typeof entry>) {
  return (
    <OnDuty
      size={size}
      variant={variant}
      className="w-72"
      duty={{ label: "Night desk", now: { id: "1", name: "Ana Silva" } }}
    />
  );
}
