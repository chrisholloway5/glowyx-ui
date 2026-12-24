"use client";

import { Button, Field, FieldError, FieldLabel, Form, VariantPicker } from "glowyx-ui";
import { useState } from "react";

const options = [
  {
    name: "Glaze",
    values: [
      { value: "Sea", color: "#3d7f8c" },
      { value: "Sand", color: "#d9c3a0" },
      { value: "Night", color: "#23283a" },
    ],
  },
  {
    name: "Volume",
    values: [
      { value: "250", label: "250 ml" },
      { value: "400", label: "400 ml" },
    ],
  },
];

const variants = [
  { id: "mug-101", options: { Glaze: "Sea", Volume: "250" } },
  { id: "mug-102", options: { Glaze: "Sea", Volume: "400" } },
  { id: "mug-201", options: { Glaze: "Sand", Volume: "250" } },
  { id: "mug-202", options: { Glaze: "Sand", Volume: "400" }, available: false },
  { id: "mug-301", options: { Glaze: "Night", Volume: "400" } },
];

export default function VariantPickerInAForm() {
  const [sent, setSent] = useState("");
  return (
    <Form
      className="flex w-full max-w-sm flex-col gap-5"
      onSubmit={(event) => {
        event.preventDefault();
        setSent(String(new FormData(event.currentTarget).get("article")));
      }}
    >
      <Field name="article">
        <FieldLabel className="mb-2 text-base">Your mug</FieldLabel>
        <VariantPicker required options={options} variants={variants} />
        <FieldError match="valueMissing">Choose a glaze and a volume.</FieldError>
      </Field>
      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit">Add to basket</Button>
        <Button type="reset" variant="ghost">
          Start again
        </Button>
      </div>
      <output className="min-h-5 text-muted-foreground text-sm">{sent && `Sent: ${sent}`}</output>
    </Form>
  );
}
