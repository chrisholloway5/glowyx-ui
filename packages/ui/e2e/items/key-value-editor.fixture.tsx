import {
  Button,
  Field,
  FieldLabel,
  Form,
  KeyValueEditor,
  type KeyValueEditorProps,
} from "glowyx-ui";
import { useState } from "react";

const pairs = [
  { id: "a", key: "PORT", value: "3000" },
  { id: "b", key: "PUBLIC_URL", value: "https://shop.example.com" },
  { id: "c", key: "LOG_LEVEL", value: "info" },
];

/** Something below that would be pushed, and what the form has sent. */
function Page(props: KeyValueEditorProps) {
  const [sent, setSent] = useState("");
  return (
    <div style={{ fontFamily: "Arial", padding: 16, maxWidth: 640 }}>
      <Form
        data-testid="form"
        onSubmit={(event) => {
          event.preventDefault();
          setSent(JSON.stringify([...new FormData(event.currentTarget)]));
        }}
      >
        <Field>
          <FieldLabel>Variables</FieldLabel>
          <KeyValueEditor data-testid="editor" name="env" {...props} />
        </Field>
        <Button type="submit">Save</Button>
      </Form>
      <output data-testid="sent">{sent}</output>
    </div>
  );
}

export function Variables() {
  return <Page defaultValue={pairs} />;
}

export function Empty() {
  return <Page />;
}

export function Secrets() {
  return (
    <Page
      secrets="optional"
      defaultValue={[
        { id: "a", key: "REGION", value: "eu-north-1" },
        { id: "b", key: "API_TOKEN", value: "", locked: true, secret: true },
        { id: "c", key: "WEBHOOK_KEY", value: "hush-7f3a", secret: true },
      ]}
    />
  );
}

export function Headers() {
  return (
    <Page
      parse="headers"
      keyLabel="Header"
      suggestions={["Accept", "Cache-Control", "Content-Type"]}
      defaultValue={[{ id: "a", key: "Accept", value: "application/json" }]}
    />
  );
}

/** A page that keeps the pairs itself. */
export function Many() {
  const [value, setValue] = useState(() =>
    Array.from({ length: 300 }, (_, at) => ({ id: `${at}`, key: `NAME_${at}`, value: `${at}` })),
  );
  return <Page value={value} onValueChange={setValue} />;
}

/** Pairs with a checkbox before them, of which one is off, and a name that is there twice. */
export function Switches() {
  return (
    <Page
      switches
      repeats
      defaultValue={[
        { id: "a", key: "tag", value: "kitchen" },
        { id: "b", key: "tag", value: "garden", off: true },
      ]}
    />
  );
}
