"use client";

import { Field, FieldLabel, PeoplePicker, type PickerPerson } from "glowyx-ui";

const ana: PickerPerson = { id: "ana", name: "Ana Silva", role: "Designer" };
const ben: PickerPerson = { id: "ben", name: "Ben Okoro", role: "Engineer" };

const found: PickerPerson[] = [
  { id: "design", name: "Design", members: [ana] },
  { id: "platform", name: "Platform", members: [ben] },
  { id: "cleo", name: "Cleo Marin", role: "Product lead" },
];

async function findPeople({ query }: { query: string }) {
  const wanted = query.toLowerCase();
  return { items: found.filter(({ name }) => name.toLowerCase().includes(wanted)) };
}

export default function PeoplePickerTeams() {
  return (
    <Field className="w-full max-w-sm">
      <FieldLabel>Share with</FieldLabel>
      <PeoplePicker<true> multiple load={findPeople} placeholder="People or teams" />
    </Field>
  );
}
