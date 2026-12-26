"use client";

import {
  type ActivityEntry,
  ActivityFeed,
  Card,
  CardAction,
  CardContent,
  CardHeader,
  CardTitle,
  Link,
  useNow,
} from "glowyx-ui";

const HOUR = 3_600_000;

const latest: (Omit<ActivityEntry, "id" | "time"> & { hours: number })[] = [
  { actor: { name: "Mara Lindt" }, action: "paid", target: { label: "Invoice 1042" }, hours: 0.2 },
  { actor: { name: "Tomás Rey" }, action: "asked for a refund", hours: 3 },
  { action: "renewed 14 subscriptions", hours: 9 },
  { actor: { name: "Aisha Khan" }, action: "joined", target: { label: "Team plan" }, hours: 30 },
  { actor: { name: "Jonas Weber" }, action: "changed the price list", hours: 52 },
];

export default function ActivityFeedDashboardPanel() {
  // This history is as old as this page. Yours has times of its own.
  const opened = useNow({ paused: true });
  const items = latest.map(({ hours, ...entry }, at) => ({
    ...entry,
    id: String(at),
    time: (opened ?? 0) - hours * HOUR,
  }));
  return (
    <Card className="w-full max-w-sm">
      <CardHeader>
        <CardTitle render={<h2 id="latest" />}>Latest activity</CardTitle>
        <CardAction>
          <Link href="#all">View all</Link>
        </CardAction>
      </CardHeader>
      <CardContent>
        <ActivityFeed
          items={opened === null ? [] : items}
          loading={opened === null}
          group="none"
          size="sm"
          variant="plain"
          aria-labelledby="latest"
        />
      </CardContent>
    </Card>
  );
}
