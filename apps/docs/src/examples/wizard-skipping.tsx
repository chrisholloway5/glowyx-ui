"use client";

import {
  ChoiceCardTitle,
  Field,
  FieldError,
  FieldLabel,
  Input,
  RadioCard,
  RadioGroup,
  Wizard,
  WizardActions,
  WizardProgress,
  WizardStep,
  type WizardStepEntry,
  WizardTitle,
} from "glowyx-ui";

const steps: WizardStepEntry[] = [
  { value: "account", title: "Account" },
  { value: "company", title: "Company", skip: ({ account }) => account?.kind !== "company" },
  { value: "address", title: "Address" },
];

export default function WizardSkipping() {
  return (
    <Wizard
      steps={steps}
      done={<p className="font-semibold text-xl">Your account is ready.</p>}
      className="max-w-lg"
    >
      <WizardProgress />
      <WizardStep value="account">
        <WizardTitle>Who is the account for?</WizardTitle>
        <Field name="kind">
          <RadioGroup aria-label="Kind of account" defaultValue="me">
            <RadioCard value="me">
              <ChoiceCardTitle>For me</ChoiceCardTitle>
            </RadioCard>
            <RadioCard value="company">
              <ChoiceCardTitle>For a company</ChoiceCardTitle>
            </RadioCard>
          </RadioGroup>
        </Field>
      </WizardStep>
      <WizardStep value="company">
        <WizardTitle />
        <Field name="name">
          <FieldLabel>Name of the company</FieldLabel>
          <Input autoComplete="organization" required />
          <FieldError />
        </Field>
        <Field name="vat">
          <FieldLabel>VAT number</FieldLabel>
          <Input />
        </Field>
      </WizardStep>
      <WizardStep value="address">
        <WizardTitle />
        <Field name="street">
          <FieldLabel>Street and number</FieldLabel>
          <Input autoComplete="street-address" required />
          <FieldError />
        </Field>
      </WizardStep>
      <WizardActions />
    </Wizard>
  );
}
