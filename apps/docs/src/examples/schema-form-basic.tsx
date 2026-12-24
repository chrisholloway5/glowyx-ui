"use client";

import { type FormSpec, SchemaForm } from "glowyx-ui";
import { useState } from "react";

const fields: FormSpec = [
  { name: "name", label: "Name", required: true, autoComplete: "name" },
  { name: "email", label: "Email", kind: "email", required: true, autoComplete: "email" },
  { name: "role", label: "Role", kind: "select", options: ["Buyer", "Accounts", "Management"] },
  {
    name: "news",
    label: "Send news about the product",
    kind: "checkbox",
    description: "Once a month at most.",
  },
];

export default function SchemaFormBasic() {
  const [saved, setSaved] = useState("");
  return (
    <SchemaForm
      aria-label="Contact details"
      className="w-full max-w-sm"
      fields={fields}
      onSubmit={(values) => setSaved(`Saved ${values.name}.`)}
    >
      <p role="status" className="text-sm empty:hidden">
        {saved}
      </p>
    </SchemaForm>
  );
}
