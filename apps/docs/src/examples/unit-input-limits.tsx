"use client";

import {
  Button,
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
  Form,
  UnitInput,
  unitSets,
} from "glowyx-ui";
import { useState } from "react";

const units = unitSets.mass.filter(({ value }) => ["kg", "g", "lb"].includes(value));

export default function BaggageWeight() {
  const [sent, setSent] = useState("");
  return (
    <Form
      aria-label="Baggage"
      className="w-full max-w-xs"
      onFormSubmit={({ weight, unit }) => setSent(`The server gets ${weight} and "${unit}".`)}
    >
      <Field name="weight">
        <FieldLabel>Weight of your bag</FieldLabel>
        <UnitInput
          units={units}
          names={["weight", "unit"]}
          defaultValue={{ amount: 32, unit: "kg" }}
          min={0}
          max={30}
          required
        />
        <FieldDescription>At most 30 kg, in any unit.</FieldDescription>
        <FieldError />
      </Field>
      <Button type="submit" className="self-start">
        Add the bag
      </Button>
      <p role="status" className="text-sm empty:-mt-6">
        {sent}
      </p>
    </Form>
  );
}
