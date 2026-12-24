"use client";

import {
  Field,
  FieldLabel,
  Form,
  Input,
  SplitButton,
  SplitButtonAction,
  SplitButtonMenu,
} from "glowyx-ui";
import { useState } from "react";

const next = { close: "Save", another: "Save and add another" };

export default function SplitButtonForm() {
  const [saved, setSaved] = useState("");
  return (
    <Form
      aria-label="New ingredient"
      className="w-full max-w-sm"
      onSubmit={(event) => {
        event.preventDefault();
        // The button that was pressed adds its own name and value.
        const { submitter } = event.nativeEvent as SubmitEvent;
        const data = new FormData(event.currentTarget, submitter);
        const then = data.get("then") === "another" ? " Add the next one." : "";
        setSaved(`${data.get("ingredient") || "The ingredient"} is saved.${then}`);
        if (then) event.currentTarget.reset();
      }}
    >
      <Field name="ingredient">
        <FieldLabel>Ingredient</FieldLabel>
        <Input autoComplete="off" defaultValue="Smoked paprika" />
      </Field>
      <SplitButton items={next} variant="secondary">
        <SplitButtonAction type="submit" name="then" />
        <SplitButtonMenu label="What comes after saving" />
      </SplitButton>
      <p role="status" className="min-h-5 text-muted-foreground text-sm">
        {saved}
      </p>
    </Form>
  );
}
