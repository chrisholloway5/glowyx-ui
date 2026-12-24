"use client";

import { Button, Field, FieldDescription, FieldError, FieldLabel, Form, toast } from "glowyx-ui";
import { RichTextEditor } from "glowyx-ui/rich-text-editor";
import { useState } from "react";

const most = 200;

export default function RichTextEditorForm() {
  const [count, setCount] = useState(0);
  return (
    <Form
      className="flex w-full max-w-md flex-col gap-4"
      onFormSubmit={() => {
        toast.success("Your review is online");
      }}
    >
      <Field
        name="review"
        validate={() => (count > most ? `Shorten it to ${most} characters.` : null)}
      >
        <FieldLabel>Your review</FieldLabel>
        <RichTextEditor
          required
          features={["bold", "italic", "bullets", "link"]}
          placeholder="How was your stay?"
          onValueChange={(_, { text }) => setCount(text.length)}
        />
        <FieldDescription className="tabular-nums">
          {count} of {most} characters
        </FieldDescription>
        <FieldError />
      </Field>
      <Button type="submit" className="self-start">
        Publish
      </Button>
    </Form>
  );
}
