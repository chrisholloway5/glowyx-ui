"use client";

import {
  Button,
  Checkbox,
  Field,
  FieldError,
  FieldLabel,
  Form,
  Input,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "glowyx-ui";
import { useState } from "react";

const plans = [
  { value: "starter", label: "Starter" },
  { value: "team", label: "Team" },
];

export default function FormBasic() {
  const [name, setName] = useState("");

  return (
    <Form
      aria-label="Sign up"
      className="w-full max-w-sm"
      onFormSubmit={(values) => setName(values.name)}
    >
      <Field name="name">
        <FieldLabel>Name</FieldLabel>
        <Input autoComplete="name" required />
        <FieldError>Enter your name.</FieldError>
      </Field>
      <Field name="email">
        <FieldLabel>Email</FieldLabel>
        <Input type="email" autoComplete="email" required />
        <FieldError match="valueMissing">Enter your email address.</FieldError>
        <FieldError match="typeMismatch">Enter an address like you@example.com.</FieldError>
      </Field>
      <Field name="plan">
        <FieldLabel>Plan</FieldLabel>
        <Select items={plans} required>
          <SelectTrigger>
            <SelectValue placeholder="Choose a plan" />
          </SelectTrigger>
          <SelectContent>
            {plans.map((plan) => (
              <SelectItem key={plan.value} value={plan.value}>
                {plan.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <FieldError>Choose a plan.</FieldError>
      </Field>
      <Field name="terms">
        <FieldLabel>
          <Checkbox required /> I agree to the terms
        </FieldLabel>
        <FieldError>Agree to the terms to sign up.</FieldError>
      </Field>
      <Button type="submit" className="self-start">
        Sign up
      </Button>
      <p role="status" className="text-sm empty:-mt-6">
        {name ? `Welcome, ${name}.` : null}
      </p>
    </Form>
  );
}
