"use client";

import { Button, Field, FieldLabel, Input, Separator, SeparatorLabel } from "glowyx-ui";

export default function LabelledSeparatorOr() {
  return (
    <div className="flex w-full max-w-sm flex-col gap-5">
      <form className="flex flex-col gap-4" onSubmit={(event) => event.preventDefault()}>
        <Field name="email">
          <FieldLabel>Email</FieldLabel>
          <Input type="email" autoComplete="email" placeholder="you@example.com" />
        </Field>
        <Button type="submit">Continue with email</Button>
      </form>
      <Separator>
        <SeparatorLabel>or</SeparatorLabel>
      </Separator>
      <Button variant="outline">Use a passkey</Button>
    </div>
  );
}
