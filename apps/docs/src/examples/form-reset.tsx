"use client";

import { Button, Field, FieldError, FieldLabel, Form, Input } from "glowyx-ui";
import { Fragment, useState } from "react";

export default function FormReset() {
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [resets, setResets] = useState(0);
  const [invited, setInvited] = useState("");

  return (
    <Form<{ name: string; email: string }>
      aria-label="Invite"
      className="w-full max-w-sm"
      errors={errors}
      onFormSubmit={({ email }) => {
        // Your server would say this.
        const taken = email === "ada@example.com";
        setErrors(taken ? { email: "This person is in the team already." } : {});
        setInvited(taken ? "" : email);
      }}
      onReset={() => {
        setErrors({});
        setResets(resets + 1);
        setInvited("");
      }}
    >
      {/* A new key gives new Fields, without their errors. The buttons stay, and so does the focus. */}
      <Fragment key={resets}>
        <Field name="name">
          <FieldLabel>Name</FieldLabel>
          <Input required />
          <FieldError />
        </Field>
        <Field name="email">
          <FieldLabel>Email</FieldLabel>
          <Input type="email" defaultValue="ada@example.com" required />
          <FieldError />
        </Field>
      </Fragment>
      <div className="flex gap-2">
        <Button type="submit">Invite</Button>
        <Button type="reset" variant="outline">
          Reset
        </Button>
      </div>
      <p role="status" className="text-sm empty:-mt-6">
        {invited ? `${invited} is invited.` : ""}
      </p>
    </Form>
  );
}
