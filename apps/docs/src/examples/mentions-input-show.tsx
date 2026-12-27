"use client";

import { Button, Field, FieldLabel, MentionsInput, MentionText } from "glowyx-ui";
import { useState } from "react";

const people = [
  { id: "user:12", label: "Ada Moreau" },
  { id: "user:13", label: "Jonas Keller" },
  { id: "user:14", label: "Mina Sato" },
];

const first = "@[Jonas Keller](user:13) has the numbers for June.";

export default function MentionsInputShow() {
  const [comments, setComments] = useState([{ id: 1, text: first }]);
  const [draft, setDraft] = useState("");

  return (
    <form
      className="flex w-full max-w-md flex-col gap-3"
      onSubmit={(event) => {
        event.preventDefault();
        if (!draft.trim()) return;
        setComments((all) => [...all, { id: all.length + 1, text: draft.trim() }]);
        setDraft("");
      }}
    >
      <ul className="flex flex-col gap-2">
        {comments.map(({ id, text }) => (
          <li key={id} className="rounded-md bg-muted px-3 py-2 text-sm">
            <MentionText value={text} />
          </li>
        ))}
      </ul>
      <Field>
        <FieldLabel>Reply</FieldLabel>
        <MentionsInput
          rows={2}
          triggers={[{ char: "@", label: "People", items: people }]}
          value={draft}
          onValueChange={setDraft}
        />
      </Field>
      <Button type="submit" className="self-end">
        Reply
      </Button>
    </form>
  );
}
