"use client";

import {
  Avatar,
  AvatarFallback,
  Combobox,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxItem,
  ComboboxList,
  ComboboxSearch,
  ComboboxTrigger,
  ComboboxValue,
  Field,
  FieldLabel,
} from "glowyx-ui";

interface Person {
  id: number;
  name: string;
  initials: string;
  team: string;
}

const people: Person[] = [
  { id: 1, name: "Amara Diallo", initials: "AD", team: "Design" },
  { id: 2, name: "Ben Whitfield", initials: "BW", team: "Support" },
  { id: 3, name: "Chiara Rossi", initials: "CR", team: "Engineering" },
  { id: 4, name: "Daniel Okafor", initials: "DO", team: "Engineering" },
  { id: 5, name: "Elif Kaya", initials: "EK", team: "Sales" },
  { id: 6, name: "Frida Lund", initials: "FL", team: "Design" },
  { id: 7, name: "Hiro Tanaka", initials: "HT", team: "Support" },
  { id: 8, name: "Ines Moreau", initials: "IM", team: "Finance" },
];

export default function SearchableSelectPeople() {
  return (
    <Field className="w-full max-w-xs">
      <FieldLabel>Assignee</FieldLabel>
      <Combobox<Person>
        items={people}
        name="assignee"
        defaultValue={people[2]}
        itemToStringLabel={(person) => person.name}
        itemToStringValue={(person) => String(person.id)}
        isItemEqualToValue={(person, value) => person.id === value.id}
      >
        <ComboboxTrigger placeholder="No one yet" showClear>
          <ComboboxValue>
            {(person: Person) => (
              <>
                <Avatar size="xs" aria-hidden="true">
                  <AvatarFallback>{person.initials}</AvatarFallback>
                </Avatar>
                <span>{person.name}</span>
              </>
            )}
          </ComboboxValue>
        </ComboboxTrigger>
        <ComboboxContent>
          <ComboboxSearch placeholder="Find a person" />
          <ComboboxEmpty>No one found.</ComboboxEmpty>
          <ComboboxList>
            {(person: Person) => (
              <ComboboxItem key={person.id} value={person}>
                <Avatar size="xs" aria-hidden="true">
                  <AvatarFallback>{person.initials}</AvatarFallback>
                </Avatar>
                <span className="flex-1">{person.name}</span>
                <span className="text-muted-foreground text-xs">{person.team}</span>
              </ComboboxItem>
            )}
          </ComboboxList>
        </ComboboxContent>
      </Combobox>
    </Field>
  );
}
