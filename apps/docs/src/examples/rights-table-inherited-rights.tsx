"use client";

import { effectiveRights, RightsTable, type RightsValue } from "glowyx-ui";
import { useState } from "react";

const roles = [
  { id: "guest", label: "Guest" },
  { id: "staff", label: "Staff", above: "guest" },
  { id: "lead", label: "Team lead", above: "staff" },
  { id: "owner", label: "Owner", fixed: "Always has everything" },
];
const groups = [
  {
    id: "rooms",
    label: "Meeting rooms",
    rights: [
      { id: "see", label: "See bookings" },
      { id: "book", label: "Book a room", needs: ["see"] },
    ],
  },
];

export default function RightsTableInheritedRights() {
  const [value, setValue] = useState<RightsValue>({
    guest: { see: "allow" },
    staff: { book: "allow" },
    lead: { book: "deny" },
    owner: { see: "allow", book: "allow" },
  });
  const lead = effectiveRights(roles, groups, value).lead?.see;
  return (
    <div className="flex w-full flex-col gap-3">
      <RightsTable roles={roles} groups={groups} value={value} onValueChange={setValue} />
      <p className="text-muted-foreground text-sm">
        A team lead sees bookings:{" "}
        {lead?.state === "deny" ? "no" : `yes, from ${lead?.source.label}`}
      </p>
    </div>
  );
}
