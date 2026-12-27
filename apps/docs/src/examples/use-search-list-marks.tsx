"use client";

import { Field, FieldLabel, Input, MatchText, useSearchList } from "glowyx-ui";

const towns = [
  { name: "Lisbon", country: "Portugal" },
  { name: "Porto", country: "Portugal" },
  { name: "Bristol", country: "United Kingdom" },
  { name: "Bruges", country: "Belgium" },
  { name: "Zürich", country: "Switzerland" },
  { name: "Bonn", country: "Germany" },
];

export default function UseSearchListMarks() {
  const { hits, search, setSearch } = useSearchList(towns, {
    text: (town) => [town.name, town.country],
  });

  return (
    <div className="flex w-full max-w-sm flex-col gap-4">
      <Field>
        <FieldLabel>Find a town or a country</FieldLabel>
        <Input type="search" value={search} onChange={(event) => setSearch(event.target.value)} />
      </Field>
      <ul aria-label="Towns" className="grid gap-y-2 text-sm">
        {hits.map(({ item, index, marks }) => (
          <li key={index}>
            <MatchText text={item.name} ranges={marks} />
            <span className="text-muted-foreground">, {item.country}</span>
          </li>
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
