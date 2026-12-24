"use client";

import {
  AutoHeight,
  Button,
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogTitle,
  DialogTrigger,
  Field,
  FieldLabel,
  Input,
} from "glowyx-ui";
import { useState } from "react";

export default function AutoHeightDialog() {
  const [step, setStep] = useState<"plan" | "address">("plan");
  const first = step === "plan";
  return (
    <Dialog onOpenChange={(open) => open && setStep("plan")}>
      <DialogTrigger render={<Button variant="outline" />}>Change plan</DialogTrigger>
      <DialogContent>
        <DialogTitle>{first ? "Move to the Team plan" : "Where to send the invoice"}</DialogTitle>
        <AutoHeight>
          {first ? (
            <DialogDescription>It starts today and renews every month.</DialogDescription>
          ) : (
            <div className="flex flex-col gap-4">
              <Field>
                <FieldLabel>Company</FieldLabel>
                <Input autoComplete="organization" />
              </Field>
              <Field>
                <FieldLabel>Street</FieldLabel>
                <Input autoComplete="street-address" />
              </Field>
              <Field>
                <FieldLabel>City</FieldLabel>
                <Input autoComplete="address-level2" />
              </Field>
            </div>
          )}
        </AutoHeight>
        <DialogFooter>
          <Button variant="outline" onClick={() => setStep(first ? "address" : "plan")}>
            {first ? "Add an address" : "Back"}
          </Button>
          <DialogClose render={<Button />}>Change plan</DialogClose>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
