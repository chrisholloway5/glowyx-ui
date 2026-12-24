"use client";

import { Button, CheckboxList, Field, FieldError, FieldLabel, Form } from "glowyx-ui";
import { useState } from "react";

const topics = [
  { value: "charts", label: "Charts" },
  { value: "forms", label: "Forms" },
  { value: "tables", label: "Tables" },
  { value: "themes", label: "Themes" },
  { value: "testing", label: "Testing" },
];

export default function CheckboxListLimit() {
  const [saved, setSaved] = useState(0);
  return (
    <Form
      className="w-full max-w-sm"
      onFormSubmit={(values) => setSaved((values.topics as string[]).length)}
    >
      <Field name="topics">
        <FieldLabel>What should the workshop be about?</FieldLabel>
        <CheckboxList options={topics} min={2} max={3} defaultValue={["charts"]} />
        <FieldError />
      </Field>
      <Button type="submit" className="self-start">
        Send
      </Button>
      <p role="status" className="text-muted-foreground text-sm">
        {saved > 0 && `Thank you. We have your ${saved} topics.`}
      </p>
    </Form>
  );
}
