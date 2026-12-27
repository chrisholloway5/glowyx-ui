"use client";

import { Field, FieldLabel, PeoplePicker, type PickerPerson } from "glowyx-ui";

const people: PickerPerson[] = [
  { id: "ana", name: "Ana Silva", role: "Designer", away: { until: "2027-05-03" } },
  { id: "ben", name: "Ben Okoro", role: "Engineer", away: true },
  { id: "kim", name: "Kim Larsen", role: "Consultant", guest: true },
];

async function findPeople({ query }: { query: string }) {
  const wanted = query.toLowerCase();
  return { items: people.filter(({ name }) => name.toLowerCase().includes(wanted)) };
}

export default function PeoplePickerGuests() {
  return (
    <Field className="w-full max-w-sm">
      <FieldLabel>Invite to the meeting</FieldLabel>
      <PeoplePicker<true>
        multiple
        load={findPeople}
        knownPeople={people}
        defaultValue={["kim"]}
        locale="en-GB"
      />
    </Field>
  );
}
