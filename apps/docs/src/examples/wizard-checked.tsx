"use client";

import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
  Input,
  Wizard,
  WizardActions,
  WizardProgress,
  WizardStep,
  WizardTitle,
} from "glowyx-ui";

const steps = [
  { value: "name", title: "Name" },
  { value: "people", title: "People" },
];

/** Stands in for a request to your server, which `signal` stops when somebody goes back. */
const isTaken = (name: string, _signal: AbortSignal) =>
  new Promise<boolean>((resolve) => setTimeout(resolve, 1200, /^harbour/i.test(name)));

export default function WizardChecked() {
  return (
    <Wizard
      steps={steps}
      labels={{ finish: "Start the team" }}
      done={<p className="font-semibold text-xl">Your team is there.</p>}
      className="max-w-lg"
    >
      <WizardProgress variant="bar" />
      <WizardStep
        value="name"
        validate={async ({ name }, { signal }) =>
          (await isTaken(name, signal)) ? { name: "There is a team of this name already." } : null
        }
      >
        <WizardTitle>What is your team called?</WizardTitle>
        <Field name="name">
          <FieldLabel>Name of the team</FieldLabel>
          <Input defaultValue="Harbour" required />
          <FieldDescription>Harbour is taken here. Try another one, too.</FieldDescription>
          <FieldError />
        </Field>
      </WizardStep>
      <WizardStep value="people">
        <WizardTitle>Who is in it?</WizardTitle>
        <Field name="email">
          <FieldLabel>E-mail of the first one</FieldLabel>
          <Input type="email" />
          <FieldError />
        </Field>
      </WizardStep>
      <WizardActions />
    </Wizard>
  );
}
