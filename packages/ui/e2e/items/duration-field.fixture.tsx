// A length in a form, as a text, in Arabic and in narrow rows, for duration-field.spec.ts.
import {
  Button,
  DurationField,
  type DurationFieldProps,
  Field,
  FieldError,
  FieldLabel,
  Form,
} from "glowyx-ui";
import { useState } from "react";

function Sent(props: DurationFieldProps) {
  const [sent, setSent] = useState("nothing");
  return (
    <Form
      style={{ width: 300 }}
      onSubmit={(event) => {
        event.preventDefault();
        setSent(String(new FormData(event.currentTarget).getAll("minutes")));
      }}
    >
      <Field name="minutes">
        <FieldLabel>Time spent</FieldLabel>
        <DurationField locale="en-US" max={480} {...props} />
        <FieldError />
      </Field>
      <Button type="submit">Save</Button>
      <output data-testid="sent">{sent}</output>
    </Form>
  );
}

export const Parts = () => <Sent />;

export const Text = () => <Sent entry="text" presets={[15, 30, 60]} />;

export const Arabic = () => (
  <DurationField aria-label="المدة" locale="ar-EG" defaultValue={90} data-testid="field" />
);

export const Narrow = () => (
  <div style={{ display: "flex", alignItems: "center", gap: 8, width: 220 }}>
    <span>Every</span>
    <DurationField
      aria-label="Every"
      locale="de-DE"
      units={["day", "hour", "minute"]}
      defaultValue={2970}
      clearable
      presets={[15, 90]}
      data-testid="field"
    />
    <Button size="sm">Save</Button>
  </div>
);
