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

/** Names beside facts that nearly fill the row. */
export function List() {
  const agents = { free: 2, busy: 1, away: 0 };
  const facts = { longest: 0, target: 5, agents };
  return (
    <QueueStatus
      now={600_000}
      queues={[
        { id: "a", label: "Billing", waiting: 12, ...facts },
        { id: "b", label: "Returns", waiting: 4, ...facts },
      ]}
    />
  );
}
