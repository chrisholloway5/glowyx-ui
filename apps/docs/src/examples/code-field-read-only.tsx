import { CodeField, Field, FieldLabel } from "glowyx-ui";

const answer = `{
  "id": "inv_2041",
  "status": "open",
  "total": 1280.5,
  "currency": "EUR",
  "lines": [
    { "name": "Design review", "hours": 8, "rate": 120 },
    { "name": "Accessibility report", "hours": 2.5, "rate": 128.2 }
  ]
}`;

export default function CodeFieldReadOnly() {
  return (
    <Field className="w-full max-w-lg">
      <FieldLabel>Answer of the server</FieldLabel>
      <CodeField readOnly size="sm" maxRows={8} defaultValue={answer} />
    </Field>
  );
}
