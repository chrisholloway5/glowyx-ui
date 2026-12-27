"use client";

import {
  Button,
  Field,
  FieldError,
  FieldLabel,
  Form,
  Input,
  Repeater,
  RepeaterItem,
} from "glowyx-ui";
import { useState } from "react";

/** Stands in for a request to your server, which knows two of the names already. */
async function invite(values: Record<string, string>): Promise<Record<string, string>> {
  await new Promise((resolve) => setTimeout(resolve, 400));
  const taken = Object.entries(values).filter(([, name]) => ["ada", "grace"].includes(name));
  return Object.fromEntries(
    taken.map(([field, name]) => [field, `${name} is in the team already.`]),
  );
}

export default function RepeaterErrors() {
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [message, setMessage] = useState("");

  return (
    <Form<Record<string, string>>
      aria-label="Invite people"
      className="w-full max-w-md"
      errors={errors}
      onFormSubmit={async (values) => {
        const wrong = await invite(values);
        const count = Object.keys(values).length;
        setErrors(wrong);
        setMessage(Object.keys(wrong).length > 0 ? "" : `${count} invited.`);
      }}
    >
      <Repeater
        layout="row"
        columns={[1]}
        name="people"
        itemLabel="Person"
        addLabel="Add a person"
        createItem={() => ""}
        defaultValue={["linus", "ada", "margaret"]}
        min={1}
        max={5}
      >
        {(person, { name }) => (
          <RepeaterItem>
            <Field name={name()} validate={(value) => (value ? null : "Enter a username.")}>
              <FieldLabel>Username</FieldLabel>
              <Input autoComplete="off" defaultValue={person} aria-required />
              <FieldError />
            </Field>
          </RepeaterItem>
        )}
      </Repeater>
      <Button type="submit" className="self-start">
        Invite
      </Button>
      <p role="status" className="text-sm empty:-mt-6">
        {message}
      </p>
    </Form>
  );
}
