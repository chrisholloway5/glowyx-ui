import { type FormSpec, SchemaForm } from "glowyx-ui";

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

export const Company = () => (
  <SchemaForm
    style={{ width: 360, padding: 24 }}
    fields={fields}
    onSubmit={async () => ({ ok: false, errors: { vat: "We need the number." } })}
  />
);

const word = "Donaudampfschifffahrtselektrizitätenhauptbetriebswerkbauunterbeamtengesellschaft";
const kinds = ["text", "number", "select", "radio", "checkboxes", "checkbox", "switch", "textarea"];
const long: FormSpec = [
  {
    title: word,
    description: word,
    fields: kinds.map((kind) => ({
      name: kind,
      label: word,
      kind,
      required: true,
      description: word,
      options: [{ value: word, description: word }, "no"],
    })),
  },
];

export const LongWords = () => <SchemaForm fields={long} columns={2} />;
