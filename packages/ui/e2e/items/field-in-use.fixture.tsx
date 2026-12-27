import { Field, FieldInUse, FieldLabel, Form, Input } from "glowyx-ui";
import { useState } from "react";

export function Theirs() {
  const [by, setBy] = useState<{ id: string; name: string } | null>(null);
  const [value, setValue] = useState("Summer");
  return (
    <div style={{ padding: 24, width: 280 }}>
      <Form
        onFormSubmit={(values) => {
          document.body.dataset.sent = String(values.title);
        }}
      >
        <FieldInUse by={by}>
          <Field name="title">
            <FieldLabel>Title</FieldLabel>
            <Input value={value} onChange={(event) => setValue(event.target.value)} />
          </Field>
        </FieldInUse>
      </Form>
      {/* The other person's doing: nobody presses anything here. */}
      <div data-testid="arrive" onPointerEnter={() => setBy({ id: "ben", name: "Ben" })}>
        Ben arrives
      </div>
      <div data-testid="type" onPointerEnter={() => setValue("Summer plan for everybody")}>
        Ben types
      </div>
    </div>
  );
}
