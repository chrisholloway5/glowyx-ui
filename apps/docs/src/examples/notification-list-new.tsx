"use client";

import {
  Avatar,
  AvatarFallback,
  Button,
  NotificationContent,
  NotificationItem,
  NotificationList,
  NotificationMedia,
} from "glowyx-ui";
import { useState } from "react";

const people = ["Ana Silva", "Ben Okoro", "Li Wei"];
const make = (count: number) =>
  Array.from({ length: count }, (_, at) => ({ id: at, name: people[at % 3] ?? "" })).reverse();

export default function NotificationListNew() {
  const [total, setTotal] = useState(8);
  const [shown, setShown] = useState(8);

  return (
    <div className="flex w-full max-w-xl flex-col gap-3">
      <Button
        size="sm"
        variant="outline"
        className="self-start"
        onClick={() => setTotal((before) => before + 1)}
      >
        Something happens
      </Button>
      <div className="h-72 overflow-y-auto rounded-xl border border-border bg-card">
        <NotificationList newCount={total - shown} onShowNew={() => setShown(total)}>
          {make(shown).map(({ id, name }) => (
            <NotificationItem key={id} href={`#message-${id}`} unread={id >= 8}>
              <NotificationMedia>
                <Avatar>
                  <AvatarFallback>{name.replace(/[^A-Z]/g, "")}</AvatarFallback>
                </Avatar>
              </NotificationMedia>
              <NotificationContent quote={`This is message ${id + 1}.`}>
                <b>{name}</b> wrote to you
              </NotificationContent>
            </NotificationItem>
          ))}
        </NotificationList>
      </div>
    </div>
  );
}
