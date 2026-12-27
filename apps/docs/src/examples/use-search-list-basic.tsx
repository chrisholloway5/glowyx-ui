"use client";

import { Field, FieldLabel, Input, useSearchList } from "glowyx-ui";

const towns = [
  "Lisbon",
  "Porto",
  "Bristol",
  "Bruges",
  "Zürich",
  "Bordeaux",
  "Lyon",
  "Marseille",
  "Porto-Vecchio",
  "Bonn",
];

export default function UseSearchListBasic() {
  const { hits, search, setSearch } = useSearchList(towns, { text: (town) => town });

  return (
    <div className="flex w-full max-w-sm flex-col gap-4">
      <Field>
        <FieldLabel>Find a town</FieldLabel>
        <Input
          type="search"
          placeholder="Try zurich or brsitol"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />
      </Field>
      <ul aria-label="Towns" className="grid gap-y-2 text-sm">
        {hits.map(({ item, index }) => (
          <li key={index}>{item}</li>
        ))}
      </ul>
      <p role="status" className="text-muted-foreground text-sm">
        {hits.length === 0
          ? "No town fits. Try fewer letters."
          : hits.length === 1
            ? "1 town"
            : `${hits.length} towns`}
      </p>
    </div>
  );
}
