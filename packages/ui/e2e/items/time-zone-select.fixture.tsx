import { Field, FieldLabel, TimeZoneSelect } from "glowyx-ui";
import { createRoot } from "react-dom/client";

createRoot(document.getElementById("root") as HTMLElement).render(
  <main style={{ padding: 16, maxWidth: 288 }}>
    <Field>
      <FieldLabel>Time zone</FieldLabel>
      <TimeZoneSelect defaultValue="Asia/Tokyo" locale="en-US" at="2026-12-24T14:30:00Z" />
    </Field>
  </main>,
);
