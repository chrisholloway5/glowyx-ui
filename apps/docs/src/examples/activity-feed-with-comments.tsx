import { type ActivityEntry, ActivityFeed } from "glowyx-ui";
import { CheckIcon } from "lucide-react";
import type { ReactNode } from "react";

const ana = { name: "Ana Silva", href: "#ana" };
const ben = { name: "Ben Okoro", href: "#ben" };

const words = (text: ReactNode) => (
  <p className="rounded-lg border border-border bg-card px-3 py-2">{text}</p>
);

const history: ActivityEntry[] = [
  {
    id: "5",
    actor: ana,
    icon: <CheckIcon />,
    tone: "success",
    action: "closed the task",
    time: "2026-12-18T16:10:00Z",
  },
  {
    id: "4",
    actor: ben,
    action: "wrote",
    time: "2026-12-18T14:32:00Z",
    detail: words("The gate is hung and swings by itself. I left the old hinges in the shed."),
  },
  {
    id: "3",
    actor: ben,
    action: "attached",
    target: { label: "gate-after.jpg", href: "#gate" },
    time: "2026-12-18T14:30:00Z",
  },
  {
    id: "2",
    actor: ana,
    action: "gave the task to",
    target: { label: "Ben Okoro", href: "#ben" },
    time: "2026-12-16T09:15:00Z",
  },
  {
    id: "1",
    actor: ana,
    action: "wrote",
    time: "2026-12-16T09:12:00Z",
    detail: words("It drags on the stones now. Could you look at it before Friday?"),
  },
];

export default function ActivityFeedWithComments() {
  return <ActivityFeed items={history} label="Mend the garden gate" className="max-w-xl" />;
}
