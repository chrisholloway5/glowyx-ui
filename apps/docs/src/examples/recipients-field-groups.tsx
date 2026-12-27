"use client";

import { type Recipient, RecipientsField } from "glowyx-ui";

const ana = { name: "Ana Silva", address: "ana@example.com" };
const ben = { name: "Ben Okoro", address: "ben@example.com" };
const design: Recipient = { name: "Design", address: "design@example.com", members: [ana, ben] };

// Stands in for your directory.
async function suggest({ query }: { query: string }) {
  const wanted = query.toLowerCase();
  return {
    items: [ana, ben, design].filter((one) =>
      `${one.name} ${one.address}`.toLowerCase().includes(wanted),
    ),
  };
}

export default function RecipientsFieldGroups() {
  return (
    <RecipientsField className="w-full max-w-lg" load={suggest} defaultValue={{ to: [design] }} />
  );
}
