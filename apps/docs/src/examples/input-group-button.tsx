"use client";

import {
  Field,
  FieldDescription,
  FieldLabel,
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from "glowyx-ui";
import { Mail } from "lucide-react";
import { useState } from "react";

export default function InputGroupWithButton() {
  const [invited, setInvited] = useState("");
  return (
    <form
      aria-label="Invite somebody"
      className="w-full max-w-sm"
      onSubmit={(event) => {
        event.preventDefault();
        setInvited(String(new FormData(event.currentTarget).get("email")));
        event.currentTarget.reset();
      }}
    >
      <Field>
        <FieldLabel>Invite by email</FieldLabel>
        <InputGroup>
          <InputGroupAddon>
            <Mail aria-hidden="true" />
          </InputGroupAddon>
          <InputGroupInput
            name="email"
            type="email"
            required
            autoComplete="off"
            placeholder="ana@example.com"
          />
          <InputGroupAddon align="end">
            <InputGroupButton type="submit" variant="default">
              Invite
            </InputGroupButton>
          </InputGroupAddon>
        </InputGroup>
        <FieldDescription aria-live="polite">
          {invited ? `We have written to ${invited}.` : "They can read and comment."}
        </FieldDescription>
      </Field>
    </form>
  );
}
