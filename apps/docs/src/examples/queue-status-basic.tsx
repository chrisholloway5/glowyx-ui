"use client";

import { type QueueState, QueueStatus, useNow } from "glowyx-ui";

const queues: QueueState[] = [
  {
    id: "billing",
    label: "Billing",
    waiting: 12,
    longest: 8,
    target: 5,
    agents: { free: 2, busy: 6, away: 1 },
  },
  { id: "orders", label: "Orders", waiting: 0, agents: { free: 3, busy: 2, away: 0 } },
  {
    id: "returns",
    label: "Returns",
    waiting: 4,
    longest: 3,
    target: 10,
    agents: { free: 0, busy: 3, away: 1 },
  },
];

export default function QueueStatusBasic() {
  // Times as old as this page. Yours come from your data.
  const opened = useNow({ paused: true }) ?? 0;
  return (
    <QueueStatus
      className="w-full max-w-md"
      queues={queues.map((queue) => ({
        ...queue,
        longest: queue.longest ? opened - Number(queue.longest) * 60_000 : null,
      }))}
      locale="en-US"
    />
  );
}
