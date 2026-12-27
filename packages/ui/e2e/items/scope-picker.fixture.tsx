import { Button, FieldError, FieldLabel, Form, Field as FormField, ScopePicker } from "glowyx-ui";
import { useState } from "react";

interface Unit {
  id: string;
  name: string;
  units?: Unit[];
}
const units: Unit[] = [
  {
    id: "sales",
    name: "Sales",
    units: [{ id: "long", name: "Pneumonoultramicroscopicsilicovolcanoconiosis research unit" }],
  },
];

export function Field() {
  return (
    <ScopePicker
      aria-label="Who"
      nodes={units}
      getId={(unit) => unit.id}
      getLabel={(unit) => unit.name}
      getChildren={(unit) => unit.units}
    />
  );
}

export function InForm() {
  const [sent, setSent] = useState("");
  return (
    <Form
      onSubmit={(event) => {
        event.preventDefault();
        setSent(String(new FormData(event.currentTarget).get("scope")));
      }}
    >
      <FormField name="scope">
        <FieldLabel>Who sees it</FieldLabel>
        <ScopePicker
          required
          nodes={units}
          getId={(unit) => unit.id}
          getLabel={(unit) => unit.name}
          getChildren={(unit) => unit.units}
        />
        <FieldError>Choose a unit</FieldError>
      </FormField>
      <Button type="submit">Save</Button>
      <output data-testid="sent">{sent}</output>
    </Form>
  );
}
