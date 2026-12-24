"use client";

import {
  Field,
  FieldDescription,
  FieldLabel,
  Form,
  Input,
  SaveBar,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Switch,
} from "glowyx-ui";

const languages = { en: "English", de: "Deutsch", fr: "Français" };

/** Stands in for your request. */
const save = () => new Promise((done) => setTimeout(done, 900));

export default function SaveBarBasic() {
  return (
    <Form className="w-full max-w-md">
      <Field name="workspace">
        <FieldLabel>Workspace</FieldLabel>
        <Input defaultValue="Lindqvist Studio" />
        <FieldDescription>Change it, and change it back.</FieldDescription>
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
      <SaveBar onSave={save} />
    </Form>
  );
}
