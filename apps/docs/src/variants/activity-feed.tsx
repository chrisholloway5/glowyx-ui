import { type ActivityEntry, ActivityFeed } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type activityFeed from "../content/items/activity-feed.ts";

const ana = { name: "Ana Silva" };
const file = (label: string) => ({ label, plural: "files" });

const history: ActivityEntry[] = [
  { id: "5", actor: ana, action: "added", target: file("gate.jpg"), time: "2026-12-18T15:20:00Z" },
  { id: "4", actor: ana, action: "added", target: file("well.jpg"), time: "2026-12-18T15:18:00Z" },
  { id: "3", actor: ana, action: "added", target: file("shed.jpg"), time: "2026-12-18T15:15:00Z" },
  {
    id: "2",
    actor: { name: "Ben Okoro" },
    action: "updated the task",
    time: "2026-12-18T11:02:00Z",
    changes: [{ field: "Status", from: "Open", to: "Done" }],
  },
  { id: "1", action: "sent the report", time: "2026-12-17T16:45:00Z" },
];

export default function ActivityFeedVariant({
  state,
  ...props
}: CombinationOf<typeof activityFeed>) {
  return (
    <ActivityFeed
      {...props}
      label={`Activity, ${Object.values(props).join(", ")}, ${state}`}
      items={state === "ready" ? history : []}
      loading={state === "loading"}
      // One table with a dozen of them scrolls as a whole.
      sticky={false}
      className="w-72 max-w-full"
    />
  );
}
