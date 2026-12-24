"use client";

import {
  Button,
  Checkout,
  CheckoutSection,
  CheckoutSectionContent,
  CheckoutSectionTitle,
  Field,
  FieldError,
  FieldLabel,
  Form,
  Input,
  Textarea,
} from "glowyx-ui";
import { useState } from "react";

export default function CheckoutSectionSinglePage() {
  const [sent, setSent] = useState(false);
  return (
    <Form aria-label="Checkout" className="w-full max-w-lg" onFormSubmit={() => setSent(true)}>
      <Checkout flow="free">
        <CheckoutSection value="contact">
          <CheckoutSectionTitle>Contact</CheckoutSectionTitle>
          <CheckoutSectionContent>
            <Field name="phone">
              <FieldLabel>Phone</FieldLabel>
              <Input type="tel" autoComplete="tel" required />
              <FieldError>Enter a number the driver can call.</FieldError>
            </Field>
          </CheckoutSectionContent>
        </CheckoutSection>
        <CheckoutSection value="delivery">
          <CheckoutSectionTitle>Delivery</CheckoutSectionTitle>
          <CheckoutSectionContent>
            <Field name="address">
              <FieldLabel>Address</FieldLabel>
              <Textarea autoComplete="street-address" rows={3} required />
              <FieldError>Enter the address.</FieldError>
            </Field>
          </CheckoutSectionContent>
        </CheckoutSection>
      </Checkout>
      <Button type="submit">{sent ? "Ordered" : "Order now"}</Button>
    </Form>
  );
}
