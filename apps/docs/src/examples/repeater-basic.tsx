"use client";

import { Field, FieldLabel, Input, Repeater, RepeaterItem } from "glowyx-ui";

const guests = [
  { name: "Ada Lovelace", email: "ada@example.com" },
  { name: "Grace Hopper", email: "grace@example.com" },
];

export default function RepeaterBasic() {
  return (
    <Repeater
      name="guests"
      itemLabel="Guest"
      addLabel="Add a guest"
      createItem={() => ({ name: "", email: "" })}
      defaultValue={guests}
      min={1}
      className="max-w-md"
    >
      {(guest, { name }) => (
        <RepeaterItem>
          <Field name={name("name")}>
            <FieldLabel>Name</FieldLabel>
            <Input autoComplete="off" defaultValue={guest.name} />
          </Field>
          <Field name={name("email")}>
            <FieldLabel>Email</FieldLabel>
            <Input type="email" autoComplete="off" defaultValue={guest.email} />
          </Field>
        </RepeaterItem>
      )}
    </Repeater>
  );
}
