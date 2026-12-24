"use client";

import { DateFilterContent, type DateFilterValue, matchesDateFilter, useToday } from "glowyx-ui";
import { useState } from "react";

const files = [
  { name: "Floor plan.pdf", changed: "2027-03-19" },
  { name: "Quote, second version.docx", changed: "2027-03-11" },
  { name: "Site photos.zip", changed: "2027-02-23" },
  { name: "Permit.pdf", changed: "2026-11-30" },
];

export default function DateFilterInline() {
  const today = useToday() ?? "2027-03-22";
  const [changed, setChanged] = useState<DateFilterValue | null>({
    operator: "between",
    start: "2027-02-01",
    end: "2027-03-15",
  });
  const shown = files.filter((file) => matchesDateFilter(changed, file.changed, { today }));
  return (
    <div className="flex w-full max-w-2xl flex-wrap gap-6">
      <aside className="flex w-72 max-w-full flex-col gap-3 rounded-lg border border-border p-4">
        <h3 className="font-medium text-sm">Changed</h3>
        <DateFilterContent
          live
          label="Changed"
          size="sm"
          locale="en-GB"
          value={changed}
          onValueChange={setChanged}
        />
      </aside>
      <ul className="min-w-48 flex-1 divide-y divide-border self-start text-sm">
        {shown.map((file) => (
          <li key={file.name} className="wrap-break-word py-2.5">
            {file.name}
          </li>
        ))}
        {shown.length === 0 && <li className="py-2.5 text-muted-foreground">No files match.</li>}
      </ul>
    </div>
  );
}
