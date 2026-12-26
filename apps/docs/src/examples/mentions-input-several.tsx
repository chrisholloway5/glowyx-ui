"use client";

import { Field, FieldDescription, FieldLabel, MentionsInput } from "glowyx-ui";
import { ListTodo, Table, Vote } from "lucide-react";

const people = [
  { id: "user:12", label: "Ada Moreau" },
  { id: "user:13", label: "Jonas Keller" },
  { id: "user:14", label: "Mina Sato" },
];

const topics = [
  { id: "topic:3", label: "Design review", description: "12 notes" },
  { id: "topic:7", label: "Spring launch", description: "40 notes" },
];

const commands = [
  { id: "table", label: "Table", icon: <Table />, text: "| Item | Who |\n| --- | --- |\n" },
  { id: "tasks", label: "Task list", icon: <ListTodo />, text: "- [ ] " },
  { id: "vote", label: "Vote", icon: <Vote />, text: "Yes or no?" },
];

export default function MentionsInputSeveral() {
  return (
    <Field name="note" className="w-full max-w-md">
      <FieldLabel>Note</FieldLabel>
      <MentionsInput
        rows={4}
        triggers={[
          { char: "@", label: "People", items: people },
          { char: "#", label: "Topics", items: topics },
          { char: "/", label: "Commands", items: commands, insert: ({ text }) => text },
        ]}
        defaultValue="For #[Design review](topic:3): can @[Mina Sato](user:14) bring the notes?"
      />
      <FieldDescription>
        Type @ for people and # for topics. Commands start with a slash, at the very beginning.
      </FieldDescription>
    </Field>
  );
}
