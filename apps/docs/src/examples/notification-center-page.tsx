"use client";

import {
  Button,
  NotificationCenterBody,
  NotificationCenterHeader,
  NotificationContent,
  NotificationGroup,
  NotificationItem,
  NotificationList,
  NotificationMedia,
} from "glowyx-ui";
import { CheckIcon, MessageSquareIcon } from "lucide-react";
import { useState } from "react";

export default function NotificationCenterPage() {
  const [unread, setUnread] = useState(true);
  return (
    <section className="w-full max-w-2xl rounded-xl border border-border bg-card">
      {/* Without the window around them, the same parts are a piece of the page. */}
      <NotificationCenterHeader>
        <Button
          variant="ghost"
          size="sm"
          onClick={() => setUnread(false)}
          disabled={!unread}
          focusableWhenDisabled
        >
          Mark all as read
        </Button>
      </NotificationCenterHeader>
      <NotificationCenterBody>
        <NotificationList>
          <NotificationGroup heading="Today">
            <NotificationItem href="#plan" unread={unread}>
              <NotificationMedia tone="info">
                <MessageSquareIcon />
              </NotificationMedia>
              <NotificationContent quote="Can you look at the path by the old well?">
                <b>Ana Silva</b> mentioned you in <b>Planting plan</b>
              </NotificationContent>
            </NotificationItem>
          </NotificationGroup>
          <NotificationGroup heading="Last week">
            <NotificationItem href="#budget">
              <NotificationMedia tone="success">
                <CheckIcon />
              </NotificationMedia>
              <NotificationContent>
                Your export of <b>Budget 2027</b> is ready
              </NotificationContent>
            </NotificationItem>
            <NotificationItem href="#gate">
              <NotificationMedia tone="info">
                <MessageSquareIcon />
              </NotificationMedia>
              <NotificationContent>
                <b>Ben Okoro</b> commented on <b>North gate</b>
              </NotificationContent>
            </NotificationItem>
          </NotificationGroup>
        </NotificationList>
      </NotificationCenterBody>
    </section>
  );
}
