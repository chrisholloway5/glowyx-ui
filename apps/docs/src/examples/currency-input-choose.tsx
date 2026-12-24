"use client";

import { Button, CurrencyInput, Field, FieldError, FieldLabel, Form } from "glowyx-ui";
import { useState } from "react";

export default function CurrencyInputChoose() {
  const [sent, setSent] = useState("");
  return (
    <Form
      aria-label="New expense"
      className="w-full max-w-xs"
      onSubmit={(event) => {
        event.preventDefault();
        const data = new FormData(event.currentTarget);
        setSent(`The server gets ${data.get("amount")} and ${data.get("currency")}.`);
      }}
    >
      <Field name="amount">
        <FieldLabel>Amount</FieldLabel>
        <CurrencyInput
          required
          currencyName="currency"
          currencies={["EUR", "USD", "GBP", "CHF", "JPY", "KWD"]}
          defaultValue="48.90"
          locale="en-US"
        />
        <FieldError match="valueMissing">Enter what you paid.</FieldError>
        <FieldError match="customError" />
      </Field>
      <Button type="submit" className="self-start">
        Add expense
      </Button>
      <p role="status" className="text-sm empty:-mt-6">
        {sent}
      </p>
    </Form>
  );
}
