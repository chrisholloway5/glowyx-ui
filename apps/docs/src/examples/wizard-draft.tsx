"use client";

import {
  Field,
  FieldError,
  FieldLabel,
  Input,
  Textarea,
  useRemembered,
  Wizard,
  WizardActions,
  WizardProgress,
  WizardStep,
  WizardTitle,
  type WizardValues,
} from "glowyx-ui";
import { useState } from "react";

interface Draft {
  step?: string;
  values?: WizardValues;
}

const steps = [
  { value: "place", title: "Place" },
  { value: "report", title: "Report" },
  { value: "contact", title: "Contact" },
];

export default function WizardDraft() {
  const stored = useRemembered<Draft>("wizard-draft-example", { defaultValue: {} });
  // The one of the last visit. What is stored from now on is for the next one.
  const [draft, setDraft] = useState<Draft>();
  if (stored.known && !draft) setDraft(stored.value);

  return (
    <div className="min-h-100 w-full max-w-lg">
      {draft && (
        <Wizard
          steps={steps}
          defaultStep={draft.step}
          defaultValues={draft.values}
          onStepChange={(step, { values }) => stored.setValue({ step, values })}
          onComplete={stored.forget}
          labels={{ finish: "Send the report" }}
          done={<p className="font-semibold text-xl">Thank you. We'll have a look at it.</p>}
        >
          <WizardProgress />
          <WizardStep value="place">
            <WizardTitle>Where is it?</WizardTitle>
            <Field name="street">
              <FieldLabel>Street</FieldLabel>
              <Input defaultValue={draft.values?.place?.street} required />
              <FieldError />
            </Field>
          </WizardStep>
          <WizardStep value="report">
            <WizardTitle>What have you seen?</WizardTitle>
            <Field name="text">
              <FieldLabel>Your report</FieldLabel>
              <Textarea rows={4} defaultValue={draft.values?.report?.text} required />
              <FieldError />
            </Field>
          </WizardStep>
          <WizardStep value="contact">
            <WizardTitle>May we ask you about it?</WizardTitle>
            <Field name="email">
              <FieldLabel>E-mail</FieldLabel>
              <Input type="email" defaultValue={draft.values?.contact?.email} />
              <FieldError />
            </Field>
          </WizardStep>
          <WizardActions />
        </Wizard>
      )}
    </div>
  );
}
