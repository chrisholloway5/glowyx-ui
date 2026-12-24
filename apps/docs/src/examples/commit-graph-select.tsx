"use client";

import { CommitGraph, type CommitGraphCommit } from "glowyx-ui";
import { useState } from "react";

type Change = CommitGraphCommit & { details: string; files: string[] };

const changes: Change[] = [
  {
    id: "d17be0952a",
    parents: ["48c2f6a0e1", "b05d3e7c68"],
    message: "Merge the reminders",
    author: "Maren",
    refs: [{ name: "main", kind: "current" }],
    details: "Guests get a message the day before they come.",
    files: ["app/bookings.ts", "app/messages.ts"],
  },
  {
    id: "48c2f6a0e1",
    parents: ["6ea9017d3f"],
    message: "Close the kitchen an hour earlier in winter",
    author: "Tobias",
    details: "From November to February the last order is at nine.",
    files: ["data/hours.json"],
  },
  {
    id: "b05d3e7c68",
    parents: ["6ea9017d3f"],
    message:
      "Write reminders in the guest's own language, and leave them out for bookings of today",
    author: "Maren",
    refs: [{ name: "reminders" }],
    details: "The language is the one of the page on which they booked.",
    files: ["app/messages.ts", "data/words.json"],
  },
  {
    id: "6ea9017d3f",
    parents: ["f2407bc9d5"],
    message: "Let guests move a booking",
    author: "Ines",
    refs: [{ name: "v3.1", kind: "tag" }],
    details: "They keep their table number when it is free at the new time.",
    files: ["app/bookings.ts"],
  },
];

export default function CommitGraphSelect() {
  const [id, setId] = useState<string | null>("b05d3e7c68");
  const change = changes.find((one) => one.id === id);
  return (
    <div className="flex w-full max-w-2xl flex-col gap-4">
      <CommitGraph
        commits={changes}
        columns={["refs", "author", "id"]}
        value={id}
        onValueChange={setId}
        label="Changes to the booking page"
      />
      <div aria-live="polite" className="rounded-lg border border-border p-4 text-sm">
        {change ? (
          <>
            <p>{change.details}</p>
            <ul className="mt-2 font-mono text-muted-foreground text-xs">
              {change.files.map((file) => (
                <li key={file} className="wrap-anywhere">
                  {file}
                </li>
              ))}
            </ul>
          </>
        ) : (
          <p className="text-muted-foreground">Pick a change to see what it did.</p>
        )}
      </div>
    </div>
  );
}
