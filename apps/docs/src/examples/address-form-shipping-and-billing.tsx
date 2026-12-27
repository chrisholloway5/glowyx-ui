"use client";

import { AddressForm, Button, Checkbox, Form, Label } from "glowyx-ui";
import { useState } from "react";

export default function AddressFormShippingAndBilling() {
  const [isSame, setSame] = useState(true);
  return (
    <Form className="w-full max-w-lg" onSubmit={(event) => event.preventDefault()}>
      <AddressForm
        legend="Delivery address"
        name="shipping"
        autoComplete="shipping"
        defaultValue={{
          name: "Ana Reyes",
          line1: "21 Mill Lane",
          city: "London",
          postalCode: "NW6 1NA",
          country: "GB",
        }}
        hideFields={["company"]}
      />
      <Label>
        <Checkbox checked={isSame} onCheckedChange={setSame} name="same" />
        The invoice goes to the same address
      </Label>
      {!isSame && (
        <AddressForm
          legend="Billing address"
          name="billing"
          autoComplete="billing"
          defaultValue={{ country: "GB" }}
        />
      )}
      <Button type="submit" className="self-start">
        Continue
      </Button>
    </Form>
  );
}
