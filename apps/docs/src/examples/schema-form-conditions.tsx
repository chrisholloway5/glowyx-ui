"use client";

import { type FormSpec, SchemaForm } from "glowyx-ui";

const fields: FormSpec = [
  {
    name: "delivery",
    label: "Delivery",
    kind: "radio",
    required: true,
    defaultValue: "home",
    options: [
      { value: "home", label: "To my door" },
      { value: "shop", label: "To a shop near me", description: "Free, and open until 8 pm." },
    ],
  },
  {
    name: "neighbour",
    label: "A neighbour may take it",
    kind: "switch",
    showIf: {
      id: "home",
      combinator: "and",
      rules: [{ id: "1", field: "delivery", operator: "is", value: "home" }],
    },
  },
  {
    name: "neighbourName",
    label: "Name of the neighbour",
    required: true,
    showIf: {
      id: "neighbour",
      combinator: "and",
      rules: [{ id: "1", field: "neighbour", operator: "is", value: true }],
    },
  },
  {
    name: "postcode",
    label: "Postcode to look near",
    required: true,
    showIf: {
      id: "shop",
      combinator: "and",
      rules: [{ id: "1", field: "delivery", operator: "is", value: "shop" }],
    },
  },
];

export default function SchemaFormConditions() {
  return (
    <SchemaForm
      aria-label="Delivery"
      className="w-full max-w-sm"
      fields={fields}
      submitLabel="Continue"
      onSubmit={() => {}}
    />
  );
}
