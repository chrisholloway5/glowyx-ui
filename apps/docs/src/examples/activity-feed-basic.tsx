"use client";

import { type ActivityEntry, ActivityFeed, useNow } from "glowyx-ui";

const HOUR = 3_600_000;
const ana = { name: "Ana Silva", href: "#ana" };
const ben = { name: "Ben Okoro", href: "#ben" };
const file = (label: string) => ({ label, href: "#file", plural: "files" });

const history: (Omit<ActivityEntry, "id" | "time"> & { hours: number })[] = [
  { actor: ana, action: "commented on", target: file("Planting plan"), hours: 0.1 },
  { actor: ben, action: "uploaded", target: file("north-gate.jpg"), hours: 1 },
  { actor: ben, action: "uploaded", target: file("south-gate.jpg"), hours: 1.1 },
  { actor: ben, action: "uploaded", target: file("old-well.jpg"), hours: 1.2 },
  { action: "sent the weekly report to", target: { label: "6 people" }, hours: 26 },
  { actor: ana, action: "invited", target: { label: "Li Wei", href: "#li" }, hours: 27 },
  { actor: ben, action: "finished", target: { label: "Clear the paths" }, hours: 74 },
  { actor: ana, action: "started the project", hours: 170 },
];

export default function ActivityFeedBasic() {
  // This history is as old as this page. Yours has times of its own: "2026-12-24T14:05:00Z".
  const opened = useNow({ paused: true });
  const items = history.map(({ hours, ...entry }, at) => ({
    ...entry,
    id: String(at),
    time: (opened ?? 0) - hours * HOUR,
  }));
  return (
    <ActivityFeed
      items={opened === null ? [] : items}
      loading={opened === null}
      className="max-w-xl"
    />
  );
}
