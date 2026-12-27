"use client";

import {
  AsyncCombobox,
  Avatar,
  AvatarFallback,
  Button,
  Field,
  FieldDescription,
  FieldLabel,
} from "glowyx-ui";
import { type FormEvent, useState } from "react";

interface Person {
  id: string;
  name: string;
  team: string;
  disabled?: boolean;
}

const people: Person[] = [
  { id: "ada", name: "Ada Berg", team: "Design", disabled: true },
  { id: "ben", name: "Ben Costa", team: "Finance" },
  { id: "carla", name: "Carla Evans", team: "Design" },
  { id: "dev", name: "Dev Haddad", team: "Support" },
  { id: "elin", name: "Elin Dahl", team: "Support" },
  { id: "femi", name: "Femi Gallo", team: "Finance" },
  { id: "grace", name: "Grace Kaya", team: "Legal" },
  { id: "hugo", name: "Hugo Jansen", team: "Legal" },
];

// Stands in for your server.
async function findPeople({ query }: { query: string }) {
  await new Promise((resolve) => setTimeout(resolve, 500));
  return {
    items: people.filter(({ name }) => name.toLowerCase().includes(query.toLowerCase())),
  };
}

export default function AsyncComboboxMultiple() {
  const [message, setMessage] = useState("Ada is in the project already.");

  function add(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const { length } = new FormData(event.currentTarget).getAll("person");
    setMessage(length === 1 ? "1 person was added." : `${length} people were added.`);
  }

  return (
    <form className="flex w-full max-w-sm flex-col items-start gap-3" onSubmit={add}>
      <Field className="w-full">
        <FieldLabel>People</FieldLabel>
        <AsyncCombobox<Person, true>
          multiple
          name="person"
          load={findPeople}
          itemToStringLabel={(person) => person.name}
          itemToStringValue={(person) => person.id}
          renderItem={({ name, team }) => (
            <>
              <Avatar size="xs" aria-hidden="true">
                <AvatarFallback>{name[0]}</AvatarFallback>
              </Avatar>
              <span className="flex min-w-0 flex-1 flex-wrap gap-x-2">
                <span className="flex-1 basis-24">{name}</span>
                <span className="text-muted-foreground">{team}</span>
              </span>
            </>
          )}
          placeholder="Find people"
        />
        <FieldDescription aria-live="polite">{message}</FieldDescription>
      </Field>
      <Button type="submit">Add to the project</Button>
    </form>
  );
}
