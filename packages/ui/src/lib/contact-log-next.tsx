"use client";

import type { RefObject } from "react";
import { Button } from "../components/ui/button.js";
import { DateTextInput } from "../components/ui/date-text-input.js";
import { Field, FieldLabel } from "../components/ui/field.js";
import { Input } from "../components/ui/input.js";
import { PeoplePicker, type PickerPerson } from "../components/ui/people-picker.js";
import type { AsyncOptionsPage, AsyncOptionsRequest } from "../hooks/use-async-options.js";
import type { TimeZoneId } from "./time-zone.js";

export interface ContactNextStep {
  what: string;
  /** A plain day, "2027-03-05". */
  day: string;
  /** The id of who does it. */
  person?: string | undefined;
}

export interface ContactLogNextProps {
  next: ContactNextStep;
  /** The outcome asks for it: it can't be taken away. */
  needed: boolean;
  /** Saving was tried without what is needed. */
  lacking: boolean;
  labels: Record<"nextWhat" | "nextDay" | "nextPerson" | "removeNext", string>;
  people: readonly PickerPerson[];
  load: (request: AsyncOptionsRequest) => Promise<AsyncOptionsPage<PickerPerson>>;
  onPeople: (people: readonly PickerPerson[]) => void;
  size: "sm" | "md" | "lg";
  disabled: boolean;
  locale: Intl.LocalesArgument;
  timeZone: TimeZoneId;
  whatRef: RefObject<HTMLInputElement | null>;
  dayRef: RefObject<HTMLInputElement | null>;
  onChange: (next: ContactNextStep) => void;
  onRemove: () => void;
}

/** The next step of a Contact Log: what, when and who. */
export function ContactLogNext({
  next,
  needed,
  lacking,
  labels,
  people,
  load,
  onPeople,
  size,
  disabled,
  locale,
  timeZone,
  whatRef,
  dayRef,
  onChange,
  onRemove,
}: ContactLogNextProps) {
  return (
    <fieldset
      data-slot="contact-log-next"
      className="flex min-w-0 flex-col gap-2 rounded-md border border-border p-3"
    >
      <legend data-slot="contact-log-legend" className="px-1 font-medium">
        {labels.nextWhat}
      </legend>
      <Field>
        <FieldLabel>{labels.nextWhat}</FieldLabel>
        <Input
          ref={whatRef as RefObject<HTMLInputElement>}
          size={size}
          required={needed}
          aria-invalid={(lacking && !next.what.trim()) || undefined}
          value={next.what}
          onChange={(event) => onChange({ ...next, what: event.target.value })}
        />
      </Field>
      <Field>
        <FieldLabel>{labels.nextDay}</FieldLabel>
        <DateTextInput
          ref={dayRef as RefObject<HTMLInputElement>}
          size={size}
          required={needed}
          locale={locale}
          timeZone={timeZone}
          disabled={disabled}
          invalid={lacking && !next.day}
          value={next.day || null}
          onValueChange={(day) => onChange({ ...next, day: day ?? "" })}
        />
      </Field>
      <Field>
        <FieldLabel>{labels.nextPerson}</FieldLabel>
        <PeoplePicker
          load={load}
          recent={people}
          knownPeople={people}
          size={size}
          disabled={disabled}
          value={next.person ?? null}
          onValueChange={(person, details) => {
            onPeople(details.people);
            onChange({ ...next, person: person ?? undefined });
          }}
        />
      </Field>
      {!needed && (
        <Button type="button" variant="ghost" size="sm" className="self-start" onClick={onRemove}>
          {labels.removeNext}
        </Button>
      )}
    </fieldset>
  );
}
