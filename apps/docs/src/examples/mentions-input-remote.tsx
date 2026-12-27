"use client";

import { Field, FieldDescription, FieldLabel, MentionsInput } from "glowyx-ui";

const people = [
  { id: "user:12", label: "Ada Moreau", description: "Lisbon" },
  { id: "user:16", label: "Adil Karim", description: "Leeds" },
  { id: "user:13", label: "Jonas Keller", description: "Vienna" },
  { id: "user:14", label: "Mina Sato", description: "Osaka" },
  { id: "user:15", label: "Tomás Rivera", description: "Lisbon" },
];

// Stands in for your server. In an app this is a fetch, which takes the signal.
async function findPeople({ query }: { query: string; signal: AbortSignal }) {
  await new Promise((resolve) => setTimeout(resolve, 700));
  const typed = query.toLowerCase();
  return people.filter(({ label }) => label.toLowerCase().includes(typed));
}

export default function MentionsInputRemote() {
  return (
    <Field name="message" className="w-full max-w-md">
      <FieldLabel>Message</FieldLabel>
      <MentionsInput triggers={[{ char: "@", label: "People", load: findPeople }]} />
      <FieldDescription>Type @ and the beginning of a name.</FieldDescription>
    </Field>
  );
}
