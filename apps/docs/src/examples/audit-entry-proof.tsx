"use client";

import { AuditEntry, type AuditEntryData } from "glowyx-ui";
import { useState } from "react";

const entries: AuditEntryData[] = [
  {
    id: "1",
    at: "2026-12-23T16:02:41Z",
    action: "Asked for a refund",
    actor: { name: "Mira Larsen", onBehalfOf: "Jonas Weber" },
    subject: { label: "Order 1042" },
    changes: [{ label: "Status", before: "Paid", after: "Refund asked for" }],
  },
  {
    id: "2",
    at: "2026-12-24T09:15:03Z",
    action: "Refused a refund",
    actor: { name: "Refund rules", kind: "system" },
    subject: { label: "Order 1042" },
    result: "refused",
    changes: [
      {
        label: "Reason",
        after:
          "The order is older than the thirty days in which money is given back without a question. A person has to look at it, at the parcel's way and at what was said on the phone, before anything is paid.",
      },
    ],
  },
];

export default function AuditEntryProof() {
  const [index, setIndex] = useState(0);
  return (
    <AuditEntry
      className="w-full max-w-xl"
      entry={entries[index] as AuditEntryData}
      locale="en-US"
      previous={index > 0 ? () => setIndex(index - 1) : undefined}
      next={index < entries.length - 1 ? () => setIndex(index + 1) : undefined}
      href="#entry"
    />
  );
}
