"use client";

import { type QueueState, QueueStatus, useNow } from "glowyx-ui";

const queues: QueueState[] = ["Billing", "Orders", "Returns", "Technical help"].map((label, i) => ({
  id: label,
  label,
  waiting: i * 3,
  longest: i ? 6 : null,
  target: 5 + i,
  agents: { free: 4 - i, busy: 2 + i, away: 0 },
}));

export default function QueueStatusWall() {
  // Times as old as this page. Yours come from your data.
  const opened = useNow({ paused: true }) ?? 0;
  return (
    <QueueStatus
      className="w-full"
      layout="tiles"
      size="lg"
      queues={queues.map((queue) => ({
        ...queue,
        longest: queue.longest ? opened - Number(queue.longest) * 60_000 : null,
      }))}
      locale="en-US"
    />
  );
}
