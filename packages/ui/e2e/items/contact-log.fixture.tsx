import { createRoot } from "react-dom/client";
import { ContactLog } from "../../src/components/ui/contact-log.js";
import { Field, FieldLabel } from "../../src/components/ui/field.js";

const kinds = [
  {
    id: "call",
    label: "A telephone call with somebody at the customer",
    outcomes: [
      { id: "a", label: "Reached" },
      { id: "b", label: "Call back", wantsNext: true },
    ],
  },
  { id: "visit", label: "Visit" },
];

const root = document.getElementById("root");
if (root)
  createRoot(root).render(
    // Inside another form's field, the piece keeps its own names.
    <Field>
      <FieldLabel>Contact</FieldLabel>
      <ContactLog
        kinds={kinds}
        people={[{ id: "ana", name: "Ana Ruiz" }]}
        locale="en-US"
        // Said in the title, for the spec.
        onSave={(entry) => {
          document.title = `Saved ${JSON.stringify(entry)}`;
        }}
      />
    </Field>,
  );
