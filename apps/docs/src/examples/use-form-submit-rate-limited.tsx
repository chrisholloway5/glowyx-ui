"use client";

import {
  Button,
  Field,
  FieldError,
  FieldLabel,
  Form,
  type FormResult,
  Input,
  useDeadline,
  useFormSubmit,
} from "glowyx-ui";

/** Stands in for a server that has had enough for now. */
async function sendCode(_: { phone: string }): Promise<FormResult> {
  await new Promise((resolve) => setTimeout(resolve, 500));
  return { ok: false, message: "Too many codes were sent to this number.", retryAfter: 10 };
}

export default function UseFormSubmitRateLimited() {
  const { submit, pending, errors, message, retryAt } = useFormSubmit(sendCode);
  const { remaining, expired } = useDeadline(retryAt);
  const waiting = retryAt !== null && !expired;

  return (
    <Form className="w-full max-w-sm" errors={errors} onFormSubmit={submit}>
      <Field name="phone">
        <FieldLabel>Phone number</FieldLabel>
        <Input type="tel" autoComplete="tel" defaultValue="+44 20 7946 0958" />
        <FieldError />
      </Field>
      <p role="alert" className="text-destructive text-sm empty:-mt-6">
        {waiting && message}
      </p>
      <Button
        type="submit"
        loading={pending}
        disabled={waiting}
        focusableWhenDisabled
        className="self-start tabular-nums"
      >
        {waiting ? `Try again in ${Math.ceil((remaining ?? 0) / 1000)} s` : "Send a code"}
      </Button>
    </Form>
  );
}
