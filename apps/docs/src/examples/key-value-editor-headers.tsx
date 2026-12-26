import { Field, FieldLabel, KeyValueEditor } from "glowyx-ui";

export default function KeyValueEditorHeaders() {
  return (
    <Field className="w-full max-w-xl">
      <FieldLabel>Headers</FieldLabel>
      <KeyValueEditor
        name="headers"
        parse="headers"
        keyLabel="Header"
        suggestions={[
          "Accept",
          "Accept-Language",
          "Authorization",
          "Cache-Control",
          "Content-Type",
          "If-None-Match",
          "Origin",
          "User-Agent",
        ]}
        defaultValue={[
          { id: "accept", key: "Accept", value: "application/json" },
          { id: "language", key: "Accept-Language", value: "en-GB, en;q=0.8" },
        ]}
      />
    </Field>
  );
}
