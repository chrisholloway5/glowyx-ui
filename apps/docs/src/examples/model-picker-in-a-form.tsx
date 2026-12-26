"use client";

import {
  Button,
  Field,
  FieldDescription,
  FieldLabel,
  Form,
  ModelPicker,
  ModelPickerContent,
  ModelPickerTrigger,
} from "glowyx-ui";
import { useState } from "react";

const models = [
  { id: "nova-3", name: "Nova 3", description: "For most questions" },
  { id: "nova-3-mini", name: "Nova 3 Mini", description: "Short answers, right away" },
  { id: "atlas", name: "Atlas", description: "Long documents and tables" },
];

export default function ModelPickerInAForm() {
  const [saved, setSaved] = useState("");
  return (
    <Form
      className="w-full max-w-xs"
      onSubmit={(event) => {
        event.preventDefault();
        setSaved(String(new FormData(event.currentTarget).get("model")));
      }}
    >
      <Field className="items-start">
        <FieldLabel>Model for new chats</FieldLabel>
        <ModelPicker name="model" models={models} defaultValue="nova-3">
          <ModelPickerTrigger variant="outline" size="md" />
          <ModelPickerContent />
        </ModelPicker>
        <FieldDescription>Each chat can change it.</FieldDescription>
      </Field>
      <div className="flex gap-2">
        <Button type="submit">Save</Button>
        <Button type="reset" variant="ghost">
          Undo
        </Button>
      </div>
      <p role="status" className="min-h-5 text-muted-foreground text-sm">
        {saved && `Saved: ${saved}`}
      </p>
    </Form>
  );
}
