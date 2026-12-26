"use client";

import { AddressForm, type AddressFormOwnProps, Button, Form } from "glowyx-ui";
import { useState } from "react";

const found = {
  city: "This city isn't in Texas.",
  postalCode: "73301 belongs to Austin.",
};

export default function AddressFormWithErrors() {
  const [errors, setErrors] = useState<AddressFormOwnProps["errors"]>(found);
  return (
    <Form
      className="w-full max-w-lg"
      // Your server answers here, and gives new errors each time.
      onSubmit={(event) => {
        event.preventDefault();
        setErrors(undefined);
      }}
    >
      <AddressForm
        legend="Delivery address"
        countries={["US"]}
        hideFields={["company"]}
        defaultValue={{
          name: "Ana Reyes",
          line1: "1 Mill Lane",
          city: "Autsin",
          region: "TX",
          postalCode: "73301",
          country: "US",
        }}
        errors={errors}
      />
      <Button type="submit" className="self-start">
        Save address
      </Button>
    </Form>
  );
}
