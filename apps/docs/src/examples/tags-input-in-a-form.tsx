"use client";

import {
  Button,
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
  Form,
  Input,
  TagsInput,
} from "glowyx-ui";
import { useState } from "react";

export default function TagsInputInAForm() {
  const [sent, setSent] = useState("");
  return (
    <Form
      aria-label="New recipe"
      className="w-full max-w-sm"
      onSubmit={(event) => {
        event.preventDefault();
        // One entry for each tag, all under the name of the Field.
        const allergens = new FormData(event.currentTarget).getAll("allergens");
        setSent(`Saved with ${allergens.join(" and ")}.`);
      }}
    >
      <Field name="title">
        <FieldLabel>Recipe</FieldLabel>
        <Input required defaultValue="Walnut loaf" />
        <FieldError />
      </Field>
      <Field name="allergens">
        <FieldLabel>Allergens</FieldLabel>
        <TagsInput required placeholder="Wheat, walnuts" />
        <FieldError match="valueMissing">Name at least one, or write “none”.</FieldError>
        <FieldError match="customError" />
        <FieldDescription>What you typed last counts too, without a comma.</FieldDescription>
      </Field>
      <Button type="submit" className="self-start">
        Save recipe
      </Button>
      <p role="status" className="text-sm empty:-mt-6">
        {sent}
      </p>
    </Form>
  );
}
