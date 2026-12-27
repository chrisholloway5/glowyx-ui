"use client";

import {
  DateFilterContent,
  type DateFilterValue,
  describeDateFilter,
  FilterBar,
  matchesDateFilter,
  type QueryCondition,
  type QueryEditorProps,
  type QueryField,
  testQuery,
  useToday,
} from "glowyx-ui";
import { useState } from "react";

const documents = [
  { name: "Lease agreement", changed: "2027-03-21" },
  { name: "Floor plan", changed: "2027-03-02" },
  { name: "Insurance", changed: "2026-11-18" },
];

function ChangedEditor({ value, onValueChange, close }: QueryEditorProps) {
  return (
    <DateFilterContent
      size="sm"
      locale="en-GB"
      value={(value as DateFilterValue | undefined) ?? null}
      onValueChange={(next) => {
        onValueChange(next);
        close();
      }}
    />
  );
}

export default function FilterBarDate() {
  const today = useToday({ now: "2027-03-22T09:00:00Z", timeZone: "Europe/London" }) ?? "";
  const [filters, setFilters] = useState<QueryCondition[]>([
    {
      id: "1",
      field: "changed",
      operator: "date",
      value: { operator: "before", date: "2027-03-10" },
    },
  ]);
  const fields: QueryField[] = [
    { id: "name", label: "Name", kind: "text" },
    {
      id: "changed",
      label: "Changed",
      kind: "date",
      // One operator that stands for all of Date Filter's, so there is none to choose beside it.
      operators: [{ value: "date", label: "", needsValue: true }],
      editor: ChangedEditor,
      describe: ({ value }) =>
        describeDateFilter(value as DateFilterValue, { locale: "en-GB", dateStyle: "medium" }),
      test: (day, { value }) =>
        matchesDateFilter(value as DateFilterValue, day as string, { today }),
    },
  ];
  const shown = documents.filter((document) => testQuery(filters, document, fields));

  return (
    <div className="flex w-full max-w-md flex-col gap-4">
      <FilterBar fields={fields} value={filters} onValueChange={setFilters} />
      <ul className="flex flex-col gap-2 text-sm">
        {shown.map(({ name, changed }) => (
          <li key={name} className="flex justify-between gap-4">
            {name}
            <time dateTime={changed} className="text-muted-foreground tabular-nums">
              {changed}
            </time>
          </li>
        ))}
        {shown.length === 0 && <li className="text-muted-foreground">No document fits.</li>}
      </ul>
    </div>
  );
}
