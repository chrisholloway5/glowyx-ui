"use client";

import {
  AddToCartButton,
  Button,
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
  Form,
  Input,
} from "glowyx-ui";
import { useEffect, useRef, useState } from "react";

export default function AddToCartButtonNotifyMe() {
  const [step, setStep] = useState<"button" | "form" | "done">("button");
  const input = useRef<HTMLInputElement>(null);
  const thanks = useRef<HTMLParagraphElement>(null);

  // What was pressed has gone, so the focus goes on to what took its place.
  useEffect(() => {
    if (step === "form") input.current?.focus();
    if (step === "done") thanks.current?.focus();
  }, [step]);

  if (step === "button") {
    return (
      <AddToCartButton
        itemName="Wool blanket"
        availability="sold-out"
        onUnavailablePress={() => setStep("form")}
      />
    );
  }
  if (step === "done") {
    return (
      <p ref={thanks} tabIndex={-1} className="text-sm focus-visible:outline-hidden">
        Thank you. We will write once, when the blanket is back.
      </p>
    );
  }
  return (
    <Form className="flex w-full max-w-sm flex-col gap-4" onFormSubmit={() => setStep("done")}>
      <Field name="email">
        <FieldLabel>Your email</FieldLabel>
        <Input ref={input} type="email" required autoComplete="email" />
        <FieldDescription>One message when it is back, and nothing else.</FieldDescription>
        <FieldError />
      </Field>
      <Button type="submit" className="self-start">
        Tell me when it is back
      </Button>
    </Form>
  );
}
