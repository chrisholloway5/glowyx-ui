import { type QueueState, QueueStatus } from "glowyx-ui";

const queues: QueueState[] = Array.from({ length: 6 }, (_, i) => ({
  id: String(i),
  label: i ? `Queue ${i}` : "Pneumonoultramicroscopicsilicovolcanoconiosis enquiries",
  waiting: 120 + i,
  longest: 0,
  target: 5,
  agents: { free: 2, busy: 1, away: 0 },
}));

export function Wall() {
  return (
    <QueueStatus queues={queues} layout="tiles" size="lg" now={600_000} onQueueClick={() => {}} />
  );
}
