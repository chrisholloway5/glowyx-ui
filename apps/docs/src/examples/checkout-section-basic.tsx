"use client";

import {
  AddressDisplay,
  Checkout,
  CheckoutSection,
  CheckoutSectionContent,
  CheckoutSectionContinue,
  CheckoutSectionSummary,
  CheckoutSectionTitle,
  ChoiceCardDescription,
  ChoiceCardTitle,
  Field,
  FieldError,
  FieldLabel,
  Form,
  Input,
  RadioCard,
  RadioGroup,
} from "glowyx-ui";
import { useState } from "react";

const payments = [
  { value: "Invoice", text: "Pay within 14 days of the delivery" },
  { value: "Bank transfer", text: "Sent when the money has arrived" },
];

/** Stands for your server. */
const save = () => new Promise((resolve) => setTimeout(resolve, 700));

const text = (data: FormData, name: string) => String(data.get(name) ?? "");

export default function CheckoutSectionBasic() {
  const [email, setEmail] = useState("");
  const [address, setAddress] = useState({ name: "", line1: "", city: "", country: "IE" });
  const [payment, setPayment] = useState("Invoice");
  return (
    <Checkout className="w-full max-w-lg">
      <CheckoutSection value="contact">
        <CheckoutSectionTitle>Contact</CheckoutSectionTitle>
        <CheckoutSectionSummary>{email}</CheckoutSectionSummary>
        <CheckoutSectionContent>
          <Form aria-label="Contact" className="gap-4">
            <Field name="email">
              <FieldLabel>Email</FieldLabel>
              <Input type="email" autoComplete="email" required />
              <FieldError match="valueMissing">Enter your email address.</FieldError>
              <FieldError match="typeMismatch">Enter an address like you@example.com.</FieldError>
            </Field>
            <CheckoutSectionContinue
              className="mt-2 self-start"
              onContinue={(data) => setEmail(text(data, "email"))}
            >
              Continue to delivery
            </CheckoutSectionContinue>
          </Form>
        </CheckoutSectionContent>
      </CheckoutSection>
      <CheckoutSection value="delivery">
        <CheckoutSectionTitle>Delivery</CheckoutSectionTitle>
        <CheckoutSectionSummary>
          <AddressDisplay size="sm" address={address} from="IE" />
        </CheckoutSectionSummary>
        <CheckoutSectionContent>
          <Form aria-label="Delivery" className="gap-4">
            <Field name="name">
              <FieldLabel>Name</FieldLabel>
              <Input autoComplete="name" required />
              <FieldError>Enter the name on the door.</FieldError>
            </Field>
            <Field name="street">
              <FieldLabel>Street and number</FieldLabel>
              <Input autoComplete="address-line1" required />
              <FieldError>Enter the street and the number.</FieldError>
            </Field>
            <Field name="city">
              <FieldLabel>Town</FieldLabel>
              <Input autoComplete="address-level2" required />
              <FieldError>Enter the town.</FieldError>
            </Field>
            <CheckoutSectionContinue
              className="mt-2 self-start"
              onContinue={async (data) => {
                await save();
                setAddress({
                  name: text(data, "name"),
                  line1: text(data, "street"),
                  city: text(data, "city"),
                  country: "IE",
                });
              }}
            >
              Continue to payment
            </CheckoutSectionContinue>
          </Form>
        </CheckoutSectionContent>
      </CheckoutSection>
      <CheckoutSection value="payment">
        <CheckoutSectionTitle>Payment</CheckoutSectionTitle>
        <CheckoutSectionSummary>{payment}</CheckoutSectionSummary>
        <CheckoutSectionContent>
          <RadioGroup aria-label="Payment" value={payment} onValueChange={setPayment}>
            {payments.map(({ value, text }) => (
              <RadioCard key={value} value={value}>
                <ChoiceCardTitle>{value}</ChoiceCardTitle>
                <ChoiceCardDescription>{text}</ChoiceCardDescription>
              </RadioCard>
            ))}
          </RadioGroup>
          <CheckoutSectionContinue onContinue={save}>Place the order</CheckoutSectionContinue>
        </CheckoutSectionContent>
      </CheckoutSection>
    </Checkout>
  );
}
