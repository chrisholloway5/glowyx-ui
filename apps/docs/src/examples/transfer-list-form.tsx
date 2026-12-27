"use client";

import {
  Button,
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
  Form,
  TransferList,
} from "glowyx-ui";
import { useState } from "react";

const languages = [
  { value: "da", label: "Dansk" },
  { value: "de", label: "Deutsch" },
  { value: "en", label: "English" },
  { value: "es", label: "Español" },
  { value: "fr", label: "Français" },
  { value: "it", label: "Italiano" },
  { value: "pl", label: "Polski" },
];

export default function LanguagesOfASite() {
  const [sent, setSent] = useState("");
  return (
    <Form
      aria-label="Languages of the site"
      className="w-full max-w-xl"
      onFormSubmit={({ languages }) => setSent(`The server gets languages=${languages}.`)}
    >
      <Field name="languages">
        <FieldLabel>Languages of the site</FieldLabel>
        <TransferList
          items={languages}
          titles={["Not used", "On the site"]}
          required
          height={200}
        />
        <FieldDescription>Each page can be translated into these.</FieldDescription>
        <FieldError match="valueMissing">Choose at least one language.</FieldError>
      </Field>
      <Button type="submit" className="self-start">
        Save
      </Button>
      <p role="status" className="text-sm empty:-mt-6">
        {sent}
      </p>
    </Form>
  );
}
