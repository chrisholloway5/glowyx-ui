"use client";

import {
  Field,
  Select,
  SelectContent,
  SelectFieldLabel,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "glowyx-ui";

interface Person {
  id: number;
  name: string;
}

// As an API might send them.
const people: Person[] = [
  { id: 1, name: "Ada Lovelace" },
  { id: 2, name: "Grace Hopper" },
  { id: 3, name: "Mary Jackson" },
];
const assignee: Person = { id: 2, name: "Grace Hopper" };

export default function SelectObjects() {
  return (
    <Field className="w-full max-w-sm">
      <Select<Person>
        name="assignee"
        defaultValue={assignee}
        itemToStringLabel={(person) => person.name}
        itemToStringValue={(person) => String(person.id)}
        isItemEqualToValue={(person, value) => person.id === value.id}
      >
        <SelectFieldLabel>Assignee</SelectFieldLabel>
        <SelectTrigger>
          <SelectValue placeholder="Pick a person" />
        </SelectTrigger>
        <SelectContent>
          {people.map((person) => (
            <SelectItem key={person.id} value={person}>
              {person.name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </Field>
  );
}
