"use client";

import { Button, Checkbox, Field, FieldError, FieldLabel, Form } from "glowyx-ui";

export default function FieldTerms() {
  return (
    <Form aria-label="Terms" className="w-full max-w-sm" onFormSubmit={() => {}}>
      <Field name="terms">
        <FieldLabel>
          <Checkbox required />
          {/* A label lays out its children in a row: the span keeps the sentence and its links in one. */}
          <span>
            I agree to the{" "}
            <a href="#terms" className="underline underline-offset-4">
              Terms of Service
            </a>{" "}
            and the{" "}
            <a href="#privacy" className="underline underline-offset-4">
              Privacy Policy
            </a>
          </span>
        </FieldLabel>
        <FieldError>Agree to both to create your account.</FieldError>
      </Field>
      <Button type="submit" className="self-start">
        Create account
      </Button>
    </Form>
  );
}
