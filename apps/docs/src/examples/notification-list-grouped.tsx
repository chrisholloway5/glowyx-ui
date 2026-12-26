"use client";

import {
  NotificationContent,
  NotificationGroup,
  NotificationItem,
  NotificationList,
  NotificationMedia,
  NotificationTime,
  useNow,
} from "glowyx-ui";
import { CreditCardIcon, ServerIcon, TriangleAlertIcon, UserPlusIcon } from "lucide-react";
import { useState } from "react";

const HOUR = 3_600_000;

export default function NotificationListGrouped() {
  const now = useNow({ paused: true }) ?? Date.UTC(2026, 11, 24);
  const [open, setOpen] = useState("disk");
  const row = (id: string) => ({ selected: open === id, onOpen: () => setOpen(id) });

  return (
    <NotificationList
      density="compact"
      className="max-w-2xl overflow-clip rounded-xl border border-border bg-card"
    >
      <NotificationGroup heading="Today">
        <NotificationItem {...row("disk")}>
          <NotificationMedia tone="warning">
            <TriangleAlertIcon />
          </NotificationMedia>
          <NotificationContent quote="It will be full in about two days.">
            The disk of <b>eu-north-1</b> is 91% full
          </NotificationContent>
          <NotificationTime value={now - 0.5 * HOUR} />
        </NotificationItem>
        <NotificationItem {...row("invoice")} unread>
          <NotificationMedia tone="error">
            <CreditCardIcon />
          </NotificationMedia>
          <NotificationContent quote="The card ending in 4242 has expired.">
            The payment for December failed
          </NotificationContent>
          <NotificationTime value={now - 3 * HOUR} />
        </NotificationItem>
      </NotificationGroup>
      <NotificationGroup heading="Earlier this week">
        <NotificationItem {...row("member")}>
          <NotificationMedia tone="default">
            <UserPlusIcon />
          </NotificationMedia>
          <NotificationContent>
            <b>Ben Okoro</b> joined the team
          </NotificationContent>
          <NotificationTime value={now - 50 * HOUR} />
        </NotificationItem>
        <NotificationItem {...row("server")}>
          <NotificationMedia tone="success">
            <ServerIcon />
          </NotificationMedia>
          <NotificationContent>
            <b>eu-north-1</b> is running again
          </NotificationContent>
          <NotificationTime value={now - 75 * HOUR} />
        </NotificationItem>
      </NotificationGroup>
    </NotificationList>
  );
}
