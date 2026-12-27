"use client";

import { AccessList } from "glowyx-ui";

const rights = [
  { id: "view", label: "Can view" },
  { id: "edit", label: "Can edit" },
  { id: "own", label: "Owner", hint: "Also who gets in" },
];

export default function AccessListGuests() {
  return (
    <AccessList
      entries={[
        {
          id: "kim",
          kind: "guest",
          name: "Kim Tanaka",
          detail: "kim@supplier.example",
          right: "view",
          until: "2027-03-31",
        },
        {
          id: "omar",
          kind: "guest",
          name: "Omar Haddad",
          detail: "omar@supplier.example",
          right: "view",
          pending: true,
        },
      ]}
      rights={rights}
      locale="en-GB"
      onRightChange={() => new Promise((done) => setTimeout(done, 800))}
      onRemove={() => new Promise((done) => setTimeout(done, 800))}
    />
  );
}
