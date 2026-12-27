"use client";

import { type FormSpec, SchemaForm } from "glowyx-ui";

const fields: FormSpec = [
  {
    title: "Company",
    description: "Stands on every invoice.",
    fields: [
      { name: "company", label: "Company", required: true, span: "full" },
      { name: "vat", label: "VAT number", description: "Begins with the country, as GB123456789." },
      { name: "order", label: "Order number" },
    ],
  },
  {
    title: "Your own fields",
    description: "Set up by your team under Customers.",
    fields: [
      { name: "tier", label: "Tier", kind: "choice", options: ["Bronze", "Silver", "Gold"] },
      { name: "discount", label: "Discount in percent", kind: "number", min: 0, max: 40 },
      {
        name: "topics",
        label: "Interested in",
        kind: "checkboxes",
        max: 2,
        options: ["Training", "Support", "Hardware"],
        description: "Two at most.",
      },
    ],
  },
];

export default function SchemaFormSections() {
  return (
    <SchemaForm
      aria-label="Customer"
      className="w-full max-w-2xl"
      fields={fields}
      columns={2}
      headingLevel={4}
      defaultValues={{ company: "Hill & Sons", tier: "Silver", topics: ["Support"] }}
      onSubmit={() => {}}
    />
  );
}
