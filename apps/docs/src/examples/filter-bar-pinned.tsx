"use client";

import { FilterBar, type QueryField } from "glowyx-ui";

const people = ["Ana Silva", "Ben Okoro", "Li Wei"];

const fields: QueryField[] = [
  {
    id: "owner",
    label: "Owner",
    kind: "choice",
    options: people.map((name) => ({ value: name, label: name })),
  },
  {
    id: "stage",
    label: "Stage",
    kind: "choice",
    options: ["Draft", "In review", "Signed"].map((name) => ({ value: name, label: name })),
  },
  { id: "value", label: "Value", kind: "number" },
  { id: "ends", label: "Ends", kind: "date" },
];

export default function FilterBarPinned() {
  return (
    <FilterBar
      aria-label="Filter contracts"
      fields={fields}
      pinned={["owner", "stage"]}
      variant="soft"
      addLabel="More"
      defaultValue={[{ id: "1", field: "stage", operator: "is", value: ["In review"] }]}
    />
  );
}
