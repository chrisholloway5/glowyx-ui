"use client";

import { Button, DateFilter, type DateFilterValue } from "glowyx-ui";
import { useState } from "react";

// As they come from a database: plain JSON.
const views = [
  { name: "Due soon", due: '{"operator":"next","amount":7,"unit":"day"}' },
  { name: "Long overdue", due: '{"operator":"older","amount":30,"unit":"day"}' },
  { name: "Without a date", due: '{"operator":"empty"}' },
];

export default function DateFilterSaved() {
  const [due, setDue] = useState<DateFilterValue | null>(JSON.parse(views[1]?.due ?? "null"));
  const address = due ? `/invoices?due=${encodeURIComponent(JSON.stringify(due))}` : "/invoices";
  return (
    <div className="flex w-full max-w-md flex-col items-start gap-4">
      <div className="flex flex-wrap gap-2">
        {views.map((view) => (
          <Button
            key={view.name}
            size="sm"
            variant="secondary"
            onClick={() => setDue(JSON.parse(view.due))}
          >
            {view.name}
          </Button>
        ))}
      </div>
      <DateFilter label="Due" locale="en-GB" value={due} onValueChange={setDue} />
      <p className="max-w-full break-all text-muted-foreground text-xs">
        <code>{address}</code>
      </p>
    </div>
  );
}
