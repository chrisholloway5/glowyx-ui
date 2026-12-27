"use client";

import { useForm } from "@tanstack/react-form";
import type { FormResult } from "glowyx-ui";
import { Button, Field, FieldError, FieldLabel, Form, Input, useFormSubmit } from "glowyx-ui";
import { useRef } from "react";
import { z } from "zod";

const newsletter = z.object({ email: z.email("Enter an address like ada@example.com.") });
type Newsletter = z.infer<typeof newsletter>;

export function NewsletterForm({ send }: { send: (values: Newsletter) => Promise<FormResult> }) {
  const formRef = useRef<HTMLFormElement>(null);
  const { submit, pending, errors, message, done } = useFormSubmit((values: Newsletter) =>
    send(values),
  );
  const form = useForm({
    defaultValues: { email: "" },
    validators: { onSubmit: newsletter },
    onSubmit: ({ value }) => submit(value),
    onSubmitInvalid: () =>
      formRef.current?.querySelector<HTMLElement>("[aria-invalid=true]")?.focus(),
  });

  return (
    <Form
      ref={formRef}
      errors={errors}
      onSubmit={(event) => {
        event.preventDefault();
        void form.handleSubmit();
      }}
      className="max-w-sm"
    >
      <form.Field name="email">
        {({ name, state, handleBlur, handleChange }) => (
          <Field name={name} invalid={!state.meta.isValid}>
            <FieldLabel>Email</FieldLabel>
            <Input
              inputMode="email"
              autoComplete="email"
              value={state.value}
              onBlur={handleBlur}
              onChange={(event) => handleChange(event.target.value)}
            />
            <FieldError>{state.meta.errors[0]?.message}</FieldError>
          </Field>
        )}
      </form.Field>
      <Button type="submit" loading={pending}>
        Subscribe
      </Button>
      <p role="status">{done ? "You’re on the list." : message}</p>
    </Form>
  );
}
