"use client";

import {
  CopyButton,
  conditionsToSearch,
  FilterBar,
  type QueryField,
  searchToConditions,
} from "glowyx-ui";
import { useMemo, useState } from "react";

const fields: QueryField[] = [
  {
    id: "type",
    label: "Type",
    kind: "choice",
    options: [
      { value: "flat", label: "Flat" },
      { value: "house", label: "House" },
      { value: "room", label: "Room" },
    ],
  },
  { id: "rent", label: "Rent", kind: "number", operators: ["at-most", "between"] },
  { id: "town", label: "Town", kind: "text", operators: ["contains", "is"] },
];

export default function FilterBarAddress() {
  // In an app this comes from the address of the page, and your router changes it.
  const [search, setSearch] = useState("type:flat,room rent:<=1200");
  const { conditions } = useMemo(() => searchToConditions(search, fields), [search]);
  const link = `https://example.com/homes?q=${encodeURIComponent(search)}`;

  return (
    <div className="flex w-full max-w-xl flex-col gap-4">
      <FilterBar
        fields={fields}
        value={conditions}
        onValueChange={(next) => setSearch(conditionsToSearch(next))}
      />
      <div className="flex items-center gap-2 rounded-md bg-muted py-1 ps-3 pe-1">
        <code className="min-w-0 flex-1 break-all text-xs">{link}</code>
        <CopyButton value={link} label="Copy the link" shape="link" size="sm" />
      </div>
    </div>
  );
}
