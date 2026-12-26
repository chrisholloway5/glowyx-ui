"use client";

import {
  Button,
  NotificationCenter,
  NotificationCenterBody,
  NotificationCenterContent,
  NotificationCenterHeader,
  NotificationCenterTrigger,
  NotificationContent,
  NotificationItem,
  NotificationList,
  NotificationMedia,
} from "glowyx-ui";
import { MessageSquareIcon } from "lucide-react";
import { useState } from "react";

const people = ["Ana Silva", "Ben Okoro", "Li Wei"];

export default function NotificationCenterLive() {
  // All that have come, those that are in the list, and those that were there when somebody looked.
  const [total, setTotal] = useState(6);
  const [listed, setListed] = useState(6);
  const [seen, setSeen] = useState(6);

  function showAll() {
    setListed(total);
    setSeen(total);
  }

  return (
    <div className="flex items-center gap-4">
      <NotificationCenter unseen={total - seen} onSeen={showAll}>
        <NotificationCenterTrigger variant="outline" />
        <NotificationCenterContent>
          <NotificationCenterHeader>
            <Button variant="ghost" size="sm" onClick={() => setTotal(total + 1)}>
              One more
            </Button>
          </NotificationCenterHeader>
          <NotificationCenterBody>
            {/* What comes while it is open waits behind a button. */}
            <NotificationList newCount={total - listed} onShowNew={showAll}>
              {Array.from({ length: listed }, (_, at) => listed - at).map((number) => (
                <NotificationItem key={number} href={`#message-${number}`} unread={number > 6}>
                  <NotificationMedia tone="info">
                    <MessageSquareIcon />
                  </NotificationMedia>
                  <NotificationContent quote={`This is message ${number}.`}>
                    <b>{people[number % 3]}</b> wrote to you
                  </NotificationContent>
                </NotificationItem>
              ))}
            </NotificationList>
          </NotificationCenterBody>
        </NotificationCenterContent>
      </NotificationCenter>
      <Button variant="outline" onClick={() => setTotal(total + 1)}>
        A message arrives
      </Button>
    </div>
  );
}
