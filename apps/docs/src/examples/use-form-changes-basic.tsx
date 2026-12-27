"use client";

import {
  Button,
  Field,
  FieldLabel,
  Form,
  Input,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Switch,
  useFormChanges,
} from "glowyx-ui";
import { type FormEvent, useRef, useState } from "react";

const languages = { en: "English", de: "Deutsch", fr: "Français" };

/** Stands in for your request. */
const save = (_data: FormData) => new Promise((done) => setTimeout(done, 900));

export default function UseFormChangesBasic() {
  const form = useRef<HTMLFormElement>(null);
  const [isSaving, setIsSaving] = useState(false);
  const { changed, isChanged, keep, restore } = useFormChanges(form);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    setIsSaving(true);
    await save(data);
    setIsSaving(false);
    // What is typed while it saves stays a change.
    keep(data);
  };

  return (
    <Form ref={form} onSubmit={submit} className="w-full max-w-sm">
      <Field name="name">
        <FieldLabel>Name</FieldLabel>
        <Input defaultValue="Ada Lovelace" />
      </Field>
      <Field name="language">
        <FieldLabel>Language</FieldLabel>
        <Select items={languages} defaultValue="en">
          <SelectTrigger className="w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {Object.entries(languages).map(([code, name]) => (
              <SelectItem key={code} value={code}>
                {name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </Field>
      <Field name="digest" className="flex-row items-center justify-between">
        <FieldLabel>Weekly summary by email</FieldLabel>
        <Switch defaultChecked />
      </Field>
      <p role="status" className="text-muted-foreground text-sm">
        {isSaving ? "Saving" : isChanged ? `Not saved: ${changed.join(", ")}.` : "All is saved."}
      </p>
      <div className="flex gap-2">
        <Button type="submit">Save</Button>
        <Button type="button" variant="outline" onClick={restore}>
          Take back
        </Button>
      </div>
    </Form>
  );
}
