"use client";

import {
  Combobox,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
  Field,
  FieldLabel,
} from "glowyx-ui";

interface Person {
  id: number;
  name: string;
}

const people: Person[] = [
  { id: 1, name: "Ada Lovelace" },
  { id: 2, name: "Grace Hopper" },
  { id: 3, name: "Katherine Johnson" },
];

// As saved earlier: equal to one of the people, but not the same object.
const assignee: Person = { id: 2, name: "Grace Hopper" };

export default function ComboboxObjects() {
  return (
    <Field className="w-full max-w-sm">
      <FieldLabel>Assignee</FieldLabel>
      <Combobox<Person>
        items={people}
        name="assignee"
        defaultValue={assignee}
        itemToStringLabel={(person) => person.name}
        itemToStringValue={(person) => String(person.id)}
        isItemEqualToValue={(person, value) => person.id === value.id}
      >
        <ComboboxInput />
        <ComboboxContent>
          <ComboboxEmpty>No one found.</ComboboxEmpty>
          <ComboboxList>
            {(person: Person) => (
              <ComboboxItem key={person.id} value={person}>
                {person.name}
              </ComboboxItem>
            )}
          </ComboboxList>
        </ComboboxContent>
      </Combobox>
    </Field>
  );
}
