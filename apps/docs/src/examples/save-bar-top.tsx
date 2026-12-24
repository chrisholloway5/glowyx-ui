"use client";

import {
  Button,
  Field,
  FieldLabel,
  Form,
  Input,
  SaveBar,
  SaveBarActions,
  SaveBarMessage,
} from "glowyx-ui";

const fields = {
  Title: "Autumn in the Engadin",
  Subtitle: "Five walks for short days",
  Author: "Mara Lindqvist",
  Address: "autumn-engadin",
  Summary: "Larches, first snow and warm huts.",
};

/** Stands in for your request. */
const save = () => new Promise((done) => setTimeout(done, 900));

export default function SaveBarTop() {
  return (
    <div className="@container h-80 w-full max-w-lg overflow-y-auto rounded-lg border border-border">
      <Form className="gap-0">
        <SaveBar side="top" variant="edge" guard={false} onSave={save} className="rounded-t-lg">
          <SaveBarMessage />
          <SaveBarActions>
            <Button variant="outline" size="sm">
              Preview
            </Button>
          </SaveBarActions>
        </SaveBar>
        <div className="flex flex-col gap-6 px-6 pt-36 pb-16 @md:pt-16">
          {Object.entries(fields).map(([label, value]) => (
            <Field key={label} name={label.toLowerCase()}>
              <FieldLabel>{label}</FieldLabel>
              <Input defaultValue={value} />
            </Field>
          ))}
        </div>
      </Form>
    </div>
  );
}
