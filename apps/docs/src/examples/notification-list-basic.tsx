"use client";

import {
  Avatar,
  AvatarFallback,
  NotificationActions,
  NotificationContent,
  NotificationItem,
  NotificationList,
  NotificationMedia,
  NotificationTime,
  useNow,
} from "glowyx-ui";
import { AtSignIcon, CheckIcon, MessageSquareIcon } from "lucide-react";
import { useState } from "react";

const MINUTE = 60_000;

export default function NotificationListBasic() {
  // These are as old as this page. Yours have times of their own: "2026-12-24T14:05:00Z".
  const now = useNow({ paused: true }) ?? Date.UTC(2026, 11, 24);
  const [unread, setUnread] = useState<Record<string, boolean>>({ mention: true, build: true });
  const row = (id: string) => ({
    href: `#${id}`,
    unread: unread[id] ?? false,
    onUnreadChange: (next: boolean) => setUnread((before) => ({ ...before, [id]: next })),
  });

  return (
    <NotificationList className="max-w-xl overflow-clip rounded-xl border border-border bg-card">
      <NotificationItem {...row("mention")}>
        <NotificationMedia badge={<AtSignIcon />}>
          <Avatar>
            <AvatarFallback>AS</AvatarFallback>
          </Avatar>
        </NotificationMedia>
        <NotificationContent quote="Can you look at the path by the old well? I think it is too narrow for a wheelchair.">
          <b>Ana Silva</b> mentioned you in <b>Planting plan</b>
        </NotificationContent>
        <NotificationTime value={now - 4 * MINUTE} />
        <NotificationActions />
      </NotificationItem>
      <NotificationItem {...row("build")}>
        <NotificationMedia tone="success">
          <CheckIcon />
        </NotificationMedia>
        <NotificationContent>
          Your export of <b>Budget 2027</b> is ready
        </NotificationContent>
        <NotificationTime value={now - 65 * MINUTE} />
        <NotificationActions />
      </NotificationItem>
      <NotificationItem {...row("comment")}>
        <NotificationMedia badge={<MessageSquareIcon />} tone="info">
          <Avatar>
            <AvatarFallback>BO</AvatarFallback>
          </Avatar>
        </NotificationMedia>
        <NotificationContent>
          <b>Ben Okoro</b> and 2 others commented on <b>North gate</b>
        </NotificationContent>
        <NotificationTime value={now - 190 * MINUTE} />
        <NotificationActions />
      </NotificationItem>
    </NotificationList>
  );
}
