"use client";

import { VirtualList } from "glowyx-ui";

const subjects = ["Rent", "Ferry tickets", "Paint", "Rope", "Coffee beans", "Lamp oil", "Stamps"];

const receipts = Array.from({ length: 2000 }, (_, index) => ({
  id: 7000 + index,
  subject: subjects[(index * 5) % subjects.length],
  amount: (((index * 37) % 900) / 10 + 4).toFixed(2),
}));

export default function VirtualListFindInPage() {
  return (
    <VirtualList
      items={receipts}
      getKey={({ id }) => id}
      // All of them are in the page: press Ctrl+F and look for 8999.
      strategy="css"
      estimate={45}
      label="Receipts"
      className="h-80 w-full max-w-sm rounded-lg border border-border"
    >
      {({ id, subject, amount }) => (
        <div className="flex h-11 items-center gap-4 border-border border-b px-4 text-sm">
          <span className="text-muted-foreground tabular-nums">{id}</span>
          <span className="min-w-0 flex-1 truncate">{subject}</span>
          <span className="tabular-nums">€{amount}</span>
        </div>
      )}
    </VirtualList>
  );
}
