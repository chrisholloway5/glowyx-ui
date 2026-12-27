"use client";

import {
  Avatar,
  AvatarFallback,
  Button,
  NotificationActions,
  NotificationContent,
  NotificationItem,
  NotificationList,
  NotificationMedia,
  NotificationTime,
  useNow,
} from "glowyx-ui";
import { useState } from "react";

const MINUTE = 60_000;

export default function NotificationListActions() {
  const now = useNow({ paused: true }) ?? Date.UTC(2026, 11, 24);
  const [answer, setAnswer] = useState<"joined" | "declined" | null>(null);

  return (
    <NotificationList className="max-w-xl overflow-clip rounded-xl border border-border bg-card">
      <NotificationItem href="#project" unread={answer === null}>
        <NotificationMedia>
          <Avatar>
            <AvatarFallback>LW</AvatarFallback>
          </Avatar>
        </NotificationMedia>
        <NotificationContent>
          <b>Li Wei</b> invited you to <b>Community garden</b>
        </NotificationContent>
        <NotificationTime value={now - 12 * MINUTE} />
        <NotificationActions aria-live="polite">
          {answer === null ? (
            <>
              <Button size="sm" onClick={() => setAnswer("joined")}>
                Accept
              </Button>
              <Button size="sm" variant="outline" onClick={() => setAnswer("declined")}>
                Decline
              </Button>
            </>
          ) : (
            <Button size="sm" variant="outline" onClick={() => setAnswer(null)}>
              {answer === "joined" ? "You joined. Undo" : "You declined. Undo"}
            </Button>
          )}
        </NotificationActions>
      </NotificationItem>
      <NotificationItem href="#file">
        <NotificationMedia>
          <Avatar>
            <AvatarFallback>AS</AvatarFallback>
          </Avatar>
        </NotificationMedia>
        <NotificationContent>
          <b>Ana Silva</b> shared <b>north-gate.jpg</b> with you
        </NotificationContent>
        <NotificationTime value={now - 300 * MINUTE} />
      </NotificationItem>
    </NotificationList>
  );
}
