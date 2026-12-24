"use client";

import { Avatar, AvatarFallback, RelativeTime, useNow } from "glowyx-ui";

const MINUTE = 60_000;

const comments = [
  { name: "Mara Lindt", initials: "ML", text: "Can we move the tasting to Friday?", ago: 0 },
  { name: "Jonas Weber", initials: "JW", text: "Friday works. I'll tell the kitchen.", ago: 8 },
  { name: "Aisha Khan", initials: "AK", text: "The new menu is in the folder.", ago: 95 },
  { name: "Tomás Rey", initials: "TR", text: "First draft, please be kind.", ago: 4 * 24 * 60 },
];

export default function RelativeTimeBasic() {
  // These comments are as old as this page. Yours have a time of their own: value={comment.sentAt}.
  const opened = useNow({ paused: true });
  return (
    <ul className="flex w-full max-w-md flex-col gap-5 text-sm">
      {comments.map(({ name, initials, text, ago }) => (
        <li key={name} className="flex gap-3">
          <Avatar aria-hidden="true">
            <AvatarFallback>{initials}</AvatarFallback>
          </Avatar>
          <div className="min-w-0 flex-1">
            <p className="flex flex-wrap items-baseline gap-x-2">
              <span className="font-medium">{name}</span>
              <RelativeTime
                value={opened === null ? null : opened - ago * MINUTE}
                tone="muted"
                className="text-xs"
              />
            </p>
            <p className="mt-0.5">{text}</p>
          </div>
        </li>
      ))}
    </ul>
  );
}
