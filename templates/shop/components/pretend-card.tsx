"use client";

import { Field, FieldItem, FieldLabel, RadioGroup, RadioGroupItem } from "glowyx-ui";
import { useId } from "react";
import { pretendWords } from "@/content/till-words";
import type { BankSays } from "@/lib/pretend";

const words = pretendWords.card;

export interface PretendCardProps {
  value: BankSays;
  onValueChange: (value: BankSays) => void;
}

/** Stands where the fields of your payment provider go. Put theirs in its place, in components/till-steps.tsx. */
export function PretendCard({ value, onValueChange }: PretendCardProps) {
  const id = useId();
  return (
    // A field of its own: it stands within the choice of how to pay, which would give its name to all four.
    <Field className="gap-3 rounded-md border border-input border-dashed p-4 text-sm">
      <p id={id} className="m-0">
        <strong className="block">{words.title}</strong>
        {words.text}
      </p>
      <RadioGroup
        aria-labelledby={id}
        value={value}
        onValueChange={(next) => onValueChange(next as BankSays)}
      >
        {Object.entries(words.answers).map(([answer, label]) => (
          <FieldItem key={answer}>
            <FieldLabel className="font-normal">
              <RadioGroupItem value={answer} />
              {label}
            </FieldLabel>
          </FieldItem>
        ))}
      </RadioGroup>
    </Field>
  );
}
