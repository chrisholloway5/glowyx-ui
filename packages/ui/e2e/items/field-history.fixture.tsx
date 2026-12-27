import { createRoot } from "react-dom/client";
import { FieldHistory } from "../../src/components/ui/field-history.js";

const long = "Waiting for the second signature of the other office, without any short word".repeat(
  3,
);

const root = document.getElementById("root");
if (root)
  createRoot(root).render(
    <FieldHistory
      label="Status"
      locale="en-US"
      timeZone="UTC"
      onRestore={() => new Promise((done) => setTimeout(done, 100))}
      entries={[
        { id: "2", value: "Sent", at: "2026-05-09T10:00:00Z" },
        { id: "1", value: long, by: "Ana Ruiz", at: "2026-05-02T10:00:00Z" },
      ]}
    />,
  );
