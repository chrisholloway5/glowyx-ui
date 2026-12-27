"use client";

import { Button, Field, FieldDescription, FieldError, FieldLabel, Form, Input } from "glowyx-ui";
import { useRef, useState } from "react";
import type { labels as ourLabels, TrackedAnswer, TrackedOrder } from "./order-tracking-data";

/** What people type to find their order. */
export interface TrackedQuestion {
  number: string;
  email: string;
}

/** Stands in until you hand in `onFind`. It is loaded when it is asked, so with yours the samples are never sent. */
const findSample = async (question: TrackedQuestion): Promise<TrackedAnswer> =>
  (await import("./order-tracking-sample")).findSample(question);

const isEmail = (text: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(text);
const textOf = (value: unknown) => String(value ?? "").trim();

export interface OrderTrackingFindProps {
  /** The order that a link has named already. Then only the email is asked for. */
  number?: string | undefined;
  onFind?: ((question: TrackedQuestion) => Promise<TrackedAnswer>) | undefined;
  onFound: (order: TrackedOrder) => void;
  labels: typeof ourLabels;
}

/** Finds an order without an account: its number, and the email that only its owner knows with it. */
export function OrderTrackingFind({
  number,
  onFind = findSample,
  onFound,
  labels,
}: OrderTrackingFindProps) {
  const [isBusy, setBusy] = useState(false);
  const [error, setError] = useState<string>();
  // An answer that comes after a second press belongs to the first question.
  const asked = useRef(0);

  const find = async (question: TrackedQuestion) => {
    asked.current += 1;
    const run = asked.current;
    setBusy(true);
    setError(undefined);
    let wrong: string | undefined;
    try {
      const answer = await onFind(question);
      if (run !== asked.current) return;
      if ("order" in answer) onFound(answer.order);
      else wrong = answer.error || labels.notFound(question.number);
    } catch (error) {
      if (run !== asked.current) return;
      console.error(error);
      wrong = labels.failed;
    }
    setBusy(false);
    setError(wrong);
  };

  return (
    <Form
      noValidate
      errors={error ? { email: error } : undefined}
      onFormSubmit={(values) => {
        if (!isBusy)
          void find({ number: number ?? textOf(values.number), email: textOf(values.email) });
      }}
      className="flex w-full min-w-0 max-w-sm flex-col items-stretch gap-5"
    >
      {number === undefined && (
        <Field name="number" validate={(value) => (textOf(value) ? null : labels.missingNumber)}>
          <FieldLabel>{labels.number}</FieldLabel>
          <Input autoComplete="off" autoCapitalize="characters" spellCheck={false} />
          <FieldDescription>{labels.numberHint}</FieldDescription>
          <FieldError />
        </Field>
      )}
      <Field
        name="email"
        validate={(value) => {
          const text = textOf(value);
          return text ? (isEmail(text) ? null : labels.wrongEmail) : labels.missingEmail;
        }}
      >
        <FieldLabel>{labels.email}</FieldLabel>
        <Input type="email" autoComplete="email" />
        <FieldError />
      </Field>
      <Button type="submit" loading={isBusy} className="h-auto min-h-10 whitespace-normal py-1.5">
        {number === undefined ? labels.find : labels.show}
      </Button>
    </Form>
  );
}
