"use client";

import { Button, Field, FieldError, FieldLabel, Form, VariantMatrix } from "glowyx-ui";
import { useState } from "react";

const options = [
  {
    name: "Flavour",
    values: [
      { value: "lemon", label: "Lemon and thyme" },
      { value: "pear", label: "Pear and ginger" },
      { value: "sour-cherry", label: "Sour cherry" },
    ],
  },
];

// A box holds six bottles, and nobody opens one.
const variants = [
  { id: "lemon", options: { Flavour: "lemon" }, step: 6, stock: 240, price: 3.4 },
  { id: "pear", options: { Flavour: "pear" }, step: 6, stock: 20, price: 3.4 },
  { id: "sour-cherry", options: { Flavour: "sour-cherry" }, step: 6, price: 3.9, min: 12 },
];

export default function VariantMatrixBoxes() {
  const [sent, setSent] = useState<string[] | null>(null);
  return (
    <Form
      className="w-full max-w-lg"
      onSubmit={(event) => {
        event.preventDefault();
        setSent(new FormData(event.currentTarget).getAll("bottles").map(String));
      }}
    >
      <Field name="bottles">
        <FieldLabel>Bottles of lemonade</FieldLabel>
        <VariantMatrix
          required
          currency="EUR"
          options={options}
          variants={variants}
          defaultValue={{ lemon: 12 }}
        />
        <FieldError />
      </Field>
      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit">Order</Button>
        {sent && <output className="text-muted-foreground text-sm">Sent: {sent.join(", ")}</output>}
      </div>
    </Form>
  );
}
