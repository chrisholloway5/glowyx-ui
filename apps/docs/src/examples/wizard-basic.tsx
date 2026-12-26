"use client";

import {
  ChoiceCardTitle,
  Field,
  FieldError,
  FieldLabel,
  Input,
  RadioCard,
  RadioGroup,
  Textarea,
  Wizard,
  WizardActions,
  WizardProgress,
  WizardStep,
  WizardTitle,
} from "glowyx-ui";

const steps = [
  { value: "you", title: "You" },
  { value: "bike", title: "Your bike" },
  { value: "day", title: "Day" },
];

export default function WizardBasic() {
  return (
    <Wizard
      steps={steps}
      labels={{ finish: "Book the service" }}
      onComplete={(values) => console.log(values)}
      done={<p className="font-semibold text-xl">Thank you. We'll see you and your bike then.</p>}
      className="max-w-lg"
    >
      <WizardProgress />
      <WizardStep value="you">
        <WizardTitle>Who are you?</WizardTitle>
        <Field name="name">
          <FieldLabel>Name</FieldLabel>
          <Input autoComplete="name" required />
          <FieldError />
        </Field>
        <Field name="email">
          <FieldLabel>E-mail</FieldLabel>
          <Input type="email" autoComplete="email" required />
          <FieldError />
        </Field>
      </WizardStep>
      <WizardStep value="bike">
        <WizardTitle />
        <Field name="make">
          <FieldLabel>Make and model</FieldLabel>
          <Input required />
          <FieldError />
        </Field>
        <Field name="problem">
          <FieldLabel>What should we look at?</FieldLabel>
          <Textarea rows={3} />
        </Field>
      </WizardStep>
      <WizardStep value="day">
        <WizardTitle>When will you bring it?</WizardTitle>
        <Field name="day">
          <RadioGroup aria-label="Day" defaultValue="Tuesday">
            {["Tuesday", "Thursday", "Saturday"].map((day) => (
              <RadioCard key={day} value={day}>
                <ChoiceCardTitle>{day}</ChoiceCardTitle>
              </RadioCard>
            ))}
          </RadioGroup>
        </Field>
      </WizardStep>
      <WizardActions />
    </Wizard>
  );
}
