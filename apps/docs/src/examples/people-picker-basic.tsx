"use client";

import { Field, FieldLabel, PeoplePicker, type PickerPerson } from "glowyx-ui";

const people: PickerPerson[] = [
  { id: "ana", name: "Ana Silva", role: "Designer" },
  { id: "ben", name: "Ben Okoro", role: "Engineer" },
  { id: "cleo", name: "Cleo Marin", role: "Product lead" },
  { id: "dan", name: "Dan Weber", role: "Support" },
];

// Stands in for your directory. In an app this is a fetch, which takes the signal.
async function findPeople({ query }: { query: string }) {
  await new Promise((resolve) => setTimeout(resolve, 300));
  const wanted = query.toLowerCase();
  return {
    items: people.filter(({ name, role }) => `${name} ${role}`.toLowerCase().includes(wanted)),
  };
}

export default function PeoplePickerBasic() {
  return (
    <Field className="w-full max-w-sm">
      <FieldLabel>Assignee</FieldLabel>
      <PeoplePicker load={findPeople} placeholder="Name or role" />
    </Field>
  );
}
