"use client";

import { type RecentRecord, RecentRecords } from "glowyx-ui";
import { useState } from "react";

const start: RecentRecord[] = [
  {
    id: "c1",
    kind: "customer",
    title: "Nordwind Bakery",
    href: "#nordwind",
    detail: "Berlin",
    at: Date.parse("2026-05-09T10:00:00Z"),
    pinned: true,
  },
  {
    id: "o1",
    kind: "order",
    title: "Order 1042",
    href: "#order-1042",
    detail: "Flour and trays",
    at: Date.parse("2026-05-08T09:00:00Z"),
  },
  {
    id: "o2",
    kind: "order",
    title: "Order 1039",
    href: "#order-1039",
    at: Date.parse("2026-05-02T16:00:00Z"),
  },
];

export default function RecentRecordsPinned() {
  const [records, setRecords] = useState(start);
  return (
    <div className="w-full max-w-sm">
      <RecentRecords
        variant="list"
        locale="en-US"
        records={records}
        kinds={{ customer: { label: "Customer" }, order: { label: "Order" } }}
        onPinnedChange={(id, pinned) =>
          setRecords((all) => all.map((one) => (one.id === id ? { ...one, pinned } : one)))
        }
        onRemove={(id) => setRecords((all) => all.filter((one) => one.id !== id))}
      />
    </div>
  );
}
