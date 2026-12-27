"use client";

import {
  Avatar,
  AvatarFallback,
  Button,
  NotificationCenter,
  NotificationCenterBody,
  NotificationCenterContent,
  NotificationCenterFooter,
  NotificationCenterHeader,
  NotificationCenterTrigger,
  NotificationContent,
  NotificationItem,
  NotificationList,
  NotificationMedia,
  toastUndo,
} from "glowyx-ui";
import { useState } from "react";

const news = [
  { id: "plan", name: "Ana Silva", what: "mentioned you in", where: "Planting plan" },
  { id: "gate", name: "Ben Okoro", what: "commented on", where: "North gate" },
  { id: "well", name: "Li Wei", what: "finished", where: "Clean the old well" },
  { id: "path", name: "Ana Silva", what: "shared", where: "Path to the orchard" },
];

export default function NotificationCenterBasic() {
  const [unseen, setUnseen] = useState(2);
  const [unread, setUnread] = useState(["plan", "gate"]);

  function readAll() {
    setUnread([]);
    toastUndo({ title: "All marked as read", onUndo: () => setUnread(unread) });
  }

  return (
    <header className="flex w-full max-w-xl items-center justify-between rounded-xl border border-border bg-card px-4 py-2">
      <span className="font-semibold">Garden club</span>
      <NotificationCenter unseen={unseen} onSeen={() => setUnseen(0)}>
        <NotificationCenterTrigger />
        <NotificationCenterContent>
          <NotificationCenterHeader>
            <Button
              variant="ghost"
              size="sm"
              onClick={readAll}
              disabled={unread.length === 0}
              focusableWhenDisabled
            >
              Mark all as read
            </Button>
          </NotificationCenterHeader>
          <NotificationCenterBody>
            <NotificationList>
              {news.map(({ id, name, what, where }) => (
                <NotificationItem
                  key={id}
                  href={`#${id}`}
                  unread={unread.includes(id)}
                  onUnreadChange={() => setUnread(unread.filter((each) => each !== id))}
                >
                  <NotificationMedia>
                    <Avatar>
                      <AvatarFallback>{name.replace(/[^A-Z]/g, "")}</AvatarFallback>
                    </Avatar>
                  </NotificationMedia>
                  <NotificationContent>
                    <b>{name}</b> {what} <b>{where}</b>
                  </NotificationContent>
                </NotificationItem>
              ))}
            </NotificationList>
          </NotificationCenterBody>
          <NotificationCenterFooter>
            <Button variant="link" size="sm" nativeButton={false} render={<a href="#all" />}>
              All notifications
            </Button>
          </NotificationCenterFooter>
        </NotificationCenterContent>
      </NotificationCenter>
    </header>
  );
}
