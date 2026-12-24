"use client";

import { Field, FieldDescription, FieldError, FieldLabel, TagsInput } from "glowyx-ui";
import { useState } from "react";

const isAddress = (tag: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(tag);

export default function TagsInputEmails() {
  const [people, setPeople] = useState(["ada@example.com", "grace@example", "linus@example.org"]);
  const wrong = people.filter((address) => !isAddress(address)).length;
  return (
    <Field name="people" className="w-full max-w-md" invalid={wrong > 0}>
      <FieldLabel>Invite people</FieldLabel>
      <TagsInput
        inputMode="email"
        placeholder="name@example.com"
        value={people}
        onValueChange={setPeople}
        validate={(tag) => (isAddress(tag) ? null : "Not a whole address")}
      />
      <FieldError>
        {wrong === 1 ? "One address needs another look." : `${wrong} addresses need another look.`}
      </FieldError>
      <FieldDescription>
        Paste a whole list if you have one. Commas, semicolons and line breaks part the addresses.
      </FieldDescription>
    </Field>
  );
}
