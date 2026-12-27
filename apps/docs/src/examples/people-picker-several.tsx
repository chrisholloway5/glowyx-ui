"use client";

import { Field, FieldLabel, PeoplePicker, type PickerPerson } from "glowyx-ui";

const self: PickerPerson = { id: "mo", name: "Mo Haddad", role: "Developer" };

const people: PickerPerson[] = [
  { id: "ana", name: "Ana Silva", role: "Designer" },
  { id: "ben", name: "Ben Okoro", role: "Engineer" },
  { id: "cleo", name: "Cleo Marin", role: "Product lead" },
  self,
];

async function findPeople({ query }: { query: string }) {
  const wanted = query.toLowerCase();
  return { items: people.filter(({ name }) => name.toLowerCase().includes(wanted)) };
}

export default function PeoplePickerSeveral() {
  return (
    <Field className="w-full max-w-sm">
      <FieldLabel>Reviewers</FieldLabel>
      <PeoplePicker<true>
        multiple
        load={findPeople}
        self={self}
        recent={[{ id: "cleo", name: "Cleo Marin", role: "Product lead" }]}
        defaultValue={["ana"]}
        knownPeople={people}
        max={3}
        name="reviewers"
      />
    </Field>
  );
}
