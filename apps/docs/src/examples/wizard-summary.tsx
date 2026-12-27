"use client";

import {
  Checkbox,
  Field,
  FieldError,
  FieldLabel,
  Input,
  Wizard,
  WizardActions,
  WizardProgress,
  WizardStep,
  WizardSummary,
  WizardTitle,
} from "glowyx-ui";

const steps = [
  { value: "guest", title: "Guest" },
  { value: "stay", title: "Stay" },
  { value: "check", title: "Check and book" },
];

export default function WizardSummaryExample() {
  return (
    <Wizard
      steps={steps}
      layout="side"
      labels={{ finish: "Book the room" }}
      onComplete={() => new Promise((resolve) => setTimeout(resolve, 1000))}
      done={<p className="font-semibold text-xl">Your room is booked.</p>}
      className="max-w-3xl"
    >
      <WizardProgress />
      <WizardStep value="guest">
        <WizardTitle />
        <Field name="name">
          <FieldLabel>Name</FieldLabel>
          <Input autoComplete="name" defaultValue="Ines Okafor" required />
          <FieldError />
        </Field>
        <Field name="phone">
          <FieldLabel>Phone</FieldLabel>
          <Input type="tel" autoComplete="tel" />
        </Field>
      </WizardStep>
      <WizardStep value="stay">
        <WizardTitle />
        <Field name="nights">
          <FieldLabel>Nights</FieldLabel>
          <Input type="number" min={1} max={14} defaultValue="2" required />
          <FieldError />
        </Field>
        <Field name="breakfast">
          <FieldLabel>
            <Checkbox defaultChecked /> With breakfast
          </FieldLabel>
        </Field>
      </WizardStep>
      <WizardStep value="check">
        <WizardTitle />
        <WizardSummary
          answers={{
            guest: ({ name, phone }) => ({ Name: name, Phone: phone }),
            stay: ({ nights, breakfast }) => ({ Nights: nights, Breakfast: breakfast }),
          }}
        />
      </WizardStep>
      <WizardActions />
    </Wizard>
  );
}
