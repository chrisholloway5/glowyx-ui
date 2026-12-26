"use client";

import {
  Avatar,
  AvatarFallback,
  Button,
  EmptyState,
  EmptyStateActions,
  EmptyStateDescription,
  EmptyStateTitle,
  MenuItem,
  NotificationActions,
  NotificationContent,
  NotificationItem,
  NotificationList,
  NotificationMedia,
} from "glowyx-ui";
import { BellOffIcon } from "lucide-react";
import { useState } from "react";

const all = [
  { id: "1", initials: "AS", name: "Ana Silva", text: "assigned you to", thing: "Clear the paths" },
  { id: "2", initials: "BO", name: "Ben Okoro", text: "finished", thing: "Order the seeds" },
  { id: "3", initials: "LW", name: "Li Wei", text: "moved the date of", thing: "Open day" },
];

export default function NotificationListArchive() {
  const [rows, setRows] = useState(all);

  return (
    <NotificationList
      className="max-w-xl overflow-clip rounded-xl border border-border bg-card"
      empty={
        <EmptyState>
          <EmptyStateTitle>You have seen it all</EmptyStateTitle>
          <EmptyStateDescription>What happens next will be here.</EmptyStateDescription>
          <EmptyStateActions>
            <Button size="sm" variant="outline" onClick={() => setRows(all)}>
              Bring them back
            </Button>
          </EmptyStateActions>
        </EmptyState>
      }
    >
      {rows.map(({ id, initials, name, text, thing }) => (
        <NotificationItem
          key={id}
          href={`#task-${id}`}
          onArchive={() => setRows((before) => before.filter((row) => row.id !== id))}
        >
          <NotificationMedia>
            <Avatar>
              <AvatarFallback>{initials}</AvatarFallback>
            </Avatar>
          </NotificationMedia>
          <NotificationContent>
            <b>{name}</b> {text} <b>{thing}</b>
          </NotificationContent>
          <NotificationActions
            menu={
              <MenuItem>
                <BellOffIcon aria-hidden="true" />
                Mute this task
              </MenuItem>
            }
          />
        </NotificationItem>
      ))}
    </NotificationList>
  );
}
