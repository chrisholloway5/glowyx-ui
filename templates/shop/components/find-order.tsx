"use client";

import {
  Button,
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
  Form,
  InlineMessage,
  Input,
} from "glowyx-ui";
import { useState } from "react";
import { orderWords } from "@/content/order-words";
import { pretendWords } from "@/content/till-words";
import { isPretend } from "@/lib/server";

const words = orderWords.find;
const textOf = (value: unknown) => String(value ?? "").trim();
const isEmail = (text: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(text);

export interface FindOrderProps {
  /** What the link has named already. */
  number?: string | undefined;
  /** Says whether there is such an order. */
  onFind: (question: { number: string; email: string }) => Promise<boolean>;
}

/** Finds an order by its number and the address it was made with, which only its owner knows together. */
export function FindOrder({ number, onFind }: FindOrderProps) {
  const [isBusy, setBusy] = useState(false);
  const [error, setError] = useState<string>();

  const find = async (values: Record<string, unknown>) => {
    if (isBusy) return;
    setBusy(true);
    setError(undefined);
    try {
      const isThere = await onFind({ number: textOf(values.number), email: textOf(values.email) });
      if (!isThere) setError(words.unknown);
    } catch {
      setError(words.failed);
    }
    setBusy(false);
  };

  return (
    <Form
      noValidate
      onFormSubmit={(values) => void find(values)}
      className="flex w-full min-w-0 max-w-md flex-col gap-5"
    >
      <Field name="number" validate={(value) => (textOf(value) ? null : words.missingNumber)}>
        <FieldLabel>{words.number}</FieldLabel>
        <Input
          defaultValue={number}
          autoComplete="off"
          autoCapitalize="characters"
          spellCheck={false}
        />
        <FieldDescription>{words.numberHint}</FieldDescription>
        <FieldError />
      </Field>
      <Field
        name="email"
        validate={(value) => {
          const text = textOf(value);
          if (!text) return words.missingEmail;
          return isEmail(text) ? null : words.wrongEmail;
        }}
      >
        <FieldLabel>{words.email}</FieldLabel>
        <Input type="email" autoComplete="email" />
        <FieldError />
      </Field>
      <InlineMessage tone="error" live="assertive">
        {error}
      </InlineMessage>
      <Button
        type="submit"
        loading={isBusy}
        className="h-auto min-h-10 self-start whitespace-normal py-1.5"
      >
        {words.button}
      </Button>
      {isPretend && (
        <p className="m-0 text-muted-foreground text-sm wrap-anywhere">
          {pretendWords.order(pretendWords.guest.number, pretendWords.guest.email)}
        </p>
      )}
    </Form>
  );
}
