"use client";

import { Avatar, AvatarFallback, Presence, useNow } from "glowyx-ui";

const MINUTE = 60_000;
const DAY = 24 * 60 * MINUTE;

const people = [
  { name: "Ana Reyes", initials: "AR", status: "online" },
  { name: "Chloé Martin", initials: "CM", status: "busy", label: "In a meeting until 15:00" },
  { name: "Ben Okafor", initials: "BO", status: "offline", ago: 5 * MINUTE },
  { name: "David Lindqvist", initials: "DL", status: "offline", ago: 3 * DAY },
  { name: "Emi Tanaka", initials: "ET", status: "offline", ago: 24 * DAY },
] as const;

export default function PresenceLastSeen() {
  // They left so long before this page was opened. Yours have a time: lastSeen={person.lastSeen}.
  const opened = useNow({ paused: true });
  return (
    <ul className="flex w-full max-w-sm flex-col gap-4">
      {people.map((person) => (
        <li key={person.name} className="flex items-center gap-3">
          <Avatar aria-hidden="true">
            <AvatarFallback>{person.initials}</AvatarFallback>
          </Avatar>
          <div className="flex min-w-0 flex-col items-start">
            <span className="font-medium text-sm">{person.name}</span>
            <Presence
              status={person.status}
              label={"label" in person ? person.label : undefined}
              lastSeen={"ago" in person && opened !== null ? opened - person.ago : null}
            />
          </div>
        </li>
      ))}
    </ul>
  );
}
