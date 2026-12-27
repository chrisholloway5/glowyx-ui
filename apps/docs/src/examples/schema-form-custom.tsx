"use client";

import { type FormSpec, PhoneInput, Rating, SchemaForm } from "glowyx-ui";

/** The kinds this app adds to the built-in ones. Any component with a value will do. */
const controls = { phone: PhoneInput, stars: Rating };

const fields: FormSpec = [
  {
    name: "phone",
    label: "Phone",
    kind: "phone",
    required: true,
    description: "For questions about this visit only.",
    // What an empty one holds, and props for this control alone.
    defaultValue: "",
    props: { defaultCountry: "GB" },
  },
  { name: "stars", label: "How was the visit?", kind: "stars", defaultValue: 0 },
  { name: "more", label: "Anything else?", kind: "textarea" },
];

export default function SchemaFormCustom() {
  return (
    <SchemaForm
      aria-label="Your visit"
      className="w-full max-w-sm"
      fields={fields}
      controls={controls}
      submitLabel="Send"
      onSubmit={() => {}}
    />
  );
}
