"use client";

import {
  Button,
  NotificationContent,
  NotificationItem,
  NotificationList,
  NotificationMedia,
  NotificationTime,
  useNow,
} from "glowyx-ui";
import { CloudUploadIcon, LeafIcon, SunIcon, UsersIcon } from "lucide-react";
import { useState } from "react";

const HOUR = 3_600_000;
const news = [
  { id: "sun", icon: <SunIcon />, text: "Five dry days are ahead", hours: 1 },
  { id: "seeds", icon: <LeafIcon />, text: "The seeds have arrived", hours: 5 },
  { id: "copy", icon: <CloudUploadIcon />, text: "Last night's backup is done", hours: 9 },
  { id: "team", icon: <UsersIcon />, text: "Four people come on Saturday", hours: 20 },
];

export default function NotificationListLoading() {
  const now = useNow({ paused: true }) ?? Date.UTC(2026, 11, 24);
  const [loading, setLoading] = useState(true);

  return (
    <div className="flex w-full max-w-xl flex-col gap-3">
      <Button
        size="sm"
        variant="outline"
        className="self-start"
        onClick={() => setLoading((before) => !before)}
      >
        {loading ? "Show what came" : "Load again"}
      </Button>
      <NotificationList
        loading={loading}
        className="overflow-clip rounded-xl border border-border bg-card"
      >
        {loading
          ? null
          : news.map(({ id, icon, text, hours }) => (
              <NotificationItem key={id} href={`#${id}`}>
                <NotificationMedia tone="brand">{icon}</NotificationMedia>
                <NotificationContent>{text}</NotificationContent>
                <NotificationTime value={now - hours * HOUR} />
              </NotificationItem>
            ))}
      </NotificationList>
    </div>
  );
}
