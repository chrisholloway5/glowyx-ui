"use client";

import {
  Button,
  Field,
  FieldError,
  FieldLabel,
  Form,
  MoneyProvider,
  SubscriptionOptions,
} from "glowyx-ui";
import { useState } from "react";

export default function SubscriptionOptionsInAForm() {
  const [sent, setSent] = useState<string | null>(null);
  return (
    <MoneyProvider currency="EUR">
      <Form className="w-full max-w-md" onFormSubmit={(values) => setSent(JSON.stringify(values))}>
        <Field name="purchase">
          <FieldLabel>House espresso, 1 kg</FieldLabel>
          <SubscriptionOptions
            name="purchase"
            required
            size="sm"
            once={{ price: "24.90" }}
            regular={{
              price: "21.90",
              intervals: [
                { value: "2-weeks", label: "two weeks" },
                { value: "4-weeks", label: "four weeks" },
              ],
              terms: "No minimum term. Change or stop it in your account.",
            }}
          />
          <FieldError match="valueMissing">Choose how you want to buy it.</FieldError>
        </Field>
        <Button type="submit">Add to cart</Button>
        {sent && <p className="break-all text-muted-foreground text-sm">Sent: {sent}</p>}
      </Form>
    </MoneyProvider>
  );
}
