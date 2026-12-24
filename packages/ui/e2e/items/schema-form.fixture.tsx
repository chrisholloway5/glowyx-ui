import { type FormSpec, SchemaForm } from "glowyx-ui";
import { createRoot } from "react-dom/client";

const fields: FormSpec = [
  { name: "name", label: "Name" },
  { name: "company", label: "For a company", kind: "checkbox" },
  { name: "email", label: "Email" },
  {
    title: "Company",
    fields: [
      {
        name: "vat",
        label: "VAT number",
        showIf: {
          id: "company",
          combinator: "and",
          rules: [{ id: "1", field: "company", operator: "is", value: true }],
        },
      },
    ],
  },
  { title: "Delivery", fields: [{ name: "street", label: "Street" }] },
];

createRoot(document.getElementById("root") as HTMLElement).render(
  <SchemaForm
    style={{ width: 360, padding: 24 }}
    fields={fields}
    onSubmit={async () => ({ ok: false, errors: { vat: "We need the number." } })}
  />,
);
