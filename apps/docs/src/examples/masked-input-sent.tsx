"use client";

import { Button, Field, FieldError, FieldLabel, Form, MaskedInput, masks } from "glowyx-ui";
import { useState } from "react";

export default function MaskedInputSent() {
  const [sent, setSent] = useState("");
  return (
    <Form
      aria-label="Add a device"
      className="w-full max-w-sm"
      onFormSubmit={(values) => setSent(JSON.stringify(values))}
    >
      <Field name="address">
        <FieldLabel>MAC address, with its colons</FieldLabel>
        <MaskedInput
          mask={masks.macAddress}
          uppercase
          submit="text"
          required
          defaultValue="00005E005301"
        />
        <FieldError />
      </Field>
      <Field name="serial">
        <FieldLabel>Serial number, without the dash</FieldLabel>
        <MaskedInput mask="aaa-0000" uppercase required defaultValue="GLX2041" />
        <FieldError />
      </Field>
      <Button type="submit" className="self-start">
        Add device
      </Button>
      <p role="status" className="wrap-anywhere text-sm empty:-mt-6">
        {sent}
      </p>
    </Form>
  );
}
