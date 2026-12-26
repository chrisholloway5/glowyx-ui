"use client";

import {
  Button,
  Checkbox,
  CheckboxGroup,
  Field,
  FieldError,
  FieldItem,
  FieldLabel,
  Fieldset,
  FieldsetLegend,
  Form,
  Input,
  SignupFormDone,
  type SignupFormValues,
  useSignupForm,
} from "glowyx-ui";

const topics = { design: "Design", code: "Code", events: "Events near you" };

export default function SignupFormOwnLayout() {
  const signup = useSignupForm(async ({ email, topics = [] }) => {
    if (topics.length === 0) return { error: "Choose at least one topic." };
    await new Promise((resolve) => setTimeout(resolve, 700));
    return email.endsWith("@example.com") ? undefined : "confirm";
  });

  if (signup.status === "confirm" || signup.status === "done") {
    return (
      <SignupFormDone
        status={signup.status}
        email={signup.email}
        onEdit={signup.edit}
        focusOnMount
        className="w-full max-w-sm"
      />
    );
  }
  return (
    <Form<SignupFormValues>
      aria-label="Choose your letters"
      className="w-full max-w-sm"
      errors={signup.errors}
      onFormSubmit={signup.submit}
    >
      <Field name="topics">
        <Fieldset render={<CheckboxGroup defaultValue={["design"]} />}>
          <FieldsetLegend>Topics</FieldsetLegend>
          {Object.entries(topics).map(([value, label]) => (
            <FieldItem key={value}>
              <FieldLabel className="font-normal">
                <Checkbox value={value} />
                {label}
              </FieldLabel>
            </FieldItem>
          ))}
        </Fieldset>
      </Field>
      <Field name="email">
        <FieldLabel>Email address</FieldLabel>
        <Input type="email" autoComplete="email" required defaultValue={signup.email} />
        <FieldError />
      </Field>
      <Button type="submit" loading={signup.status === "pending"} className="self-start">
        Subscribe
      </Button>
    </Form>
  );
}
