"use client";

import { Button, Field, FieldError, FieldLabel, Form, SignaturePad } from "glowyx-ui";
import { useState } from "react";

export default function SignaturePadForm() {
  const [sent, setSent] = useState("");
  return (
    <Form
      aria-label="Consent"
      className="w-full max-w-md"
      onFormSubmit={({ signature }) => setSent(String(signature))}
    >
      <Field name="signature">
        <FieldLabel>Signature of a parent</FieldLabel>
        <SignaturePad required format="png" typedName="signer" />
        <FieldError match="valueMissing">Sign before you send the form.</FieldError>
      </Field>
      <div className="flex gap-2">
        <Button type="submit">Send</Button>
        <Button type="reset" variant="outline">
          Start again
        </Button>
      </div>
      <div role="status">
        {sent && (
          <figure className="flex flex-col gap-2 text-sm">
            <figcaption>The server gets this picture:</figcaption>
            {/* biome-ignore lint/performance/noImgElement: an address of its own data needs no loader. */}
            <img
              src={sent}
              alt="Your signature"
              className="max-h-24 max-w-full self-start rounded-md border border-border bg-white p-2"
            />
          </figure>
        )}
      </div>
    </Form>
  );
}
