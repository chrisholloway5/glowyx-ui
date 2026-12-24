"use client";

import {
  Avatar,
  AvatarFallback,
  Field,
  FieldLabel,
  MultiSelect,
  MultiSelectChip,
  MultiSelectContent,
  MultiSelectEmpty,
  MultiSelectField,
  MultiSelectItem,
  MultiSelectList,
} from "glowyx-ui";

interface Person {
  name: string;
  initials: string;
  address: string;
}

const people: Person[] = [
  { name: "Amara Osei", initials: "AO", address: "amara@example.com" },
  { name: "Elif Kaya", initials: "EK", address: "elif@example.com" },
  { name: "Jonas Weber", initials: "JW", address: "jonas@example.com" },
  { name: "Mei Tanaka", initials: "MT", address: "mei@example.com" },
  { name: "Rafael Costa", initials: "RC", address: "rafael@example.com" },
];

export default function MultiSelectPeople() {
  return (
    <Field className="w-full max-w-md">
      <FieldLabel>Invite</FieldLabel>
      <MultiSelect<Person>
        items={people}
        defaultValue={people.slice(1, 3)}
        itemToStringLabel={(person) => person.name}
        itemToStringValue={(person) => person.address}
        filter={({ name, address }, text) =>
          `${name} ${address}`.toLowerCase().includes(text.toLowerCase())
        }
      >
        <MultiSelectField placeholder="Name or address">
          {(person: Person) => (
            <MultiSelectChip
              media={
                <Avatar className="size-4.5 text-[0.5rem]">
                  <AvatarFallback>{person.initials}</AvatarFallback>
                </Avatar>
              }
            />
          )}
        </MultiSelectField>
        <MultiSelectContent>
          <MultiSelectEmpty>Nobody has that name or address</MultiSelectEmpty>
          <MultiSelectList>
            {(person: Person) => (
              <MultiSelectItem key={person.address} value={person}>
                <Avatar size="sm">
                  <AvatarFallback>{person.initials}</AvatarFallback>
                </Avatar>
                <span className="min-w-0">
                  <span className="block">{person.name}</span>
                  <span className="block text-muted-foreground text-xs">{person.address}</span>
                </span>
              </MultiSelectItem>
            )}
          </MultiSelectList>
        </MultiSelectContent>
      </MultiSelect>
    </Field>
  );
}
