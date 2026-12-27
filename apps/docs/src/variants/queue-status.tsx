import { QueueStatus } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type entry from "../content/items/queue-status.ts";

export default function QueueStatusVariant({ size, layout }: CombinationOf<typeof entry>) {
  return (
    <QueueStatus
      size={size}
      layout={layout}
      className="w-full max-w-72"
      queues={[{ id: "1", label: "Billing", waiting: 3, agents: { free: 1, busy: 4, away: 0 } }]}
    />
  );
}
