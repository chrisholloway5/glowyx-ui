import type { RefObject } from "react";
import { Button } from "../components/ui/button.js";
import { DateTextInput, type DateTextInputProps } from "../components/ui/date-text-input.js";
import { DurationField } from "../components/ui/duration-field.js";
import { Field, FieldError, FieldLabel } from "../components/ui/field.js";
import { Input } from "../components/ui/input.js";
import {
  PeoplePicker,
  type PeoplePickerProps,
  type PickerPerson,
} from "../components/ui/people-picker.js";
import type { AsyncOptionsPage, AsyncOptionsRequest } from "../hooks/use-async-options.js";
import { type TimeZoneId, toInstant, toWallTime } from "./time-zone.js";

export interface ContactNextStep {
  what: string;
  /** A plain day, "2027-03-05". */
  day: string;
  /** The id of who does it. */
  person?: string | undefined;
}

/** What all the fields of a Contact Log are given. */
interface SharedProps {
  size: "sm" | "md" | "lg";
  disabled: boolean;
  locale: Intl.LocalesArgument;
  timeZone: TimeZoneId;
  dateLabels?: DateTextInputProps["labels"] | undefined;
}

export interface ContactLogNextProps extends SharedProps {
  next: ContactNextStep;
  /** The outcome asks for it: it can't be taken away. */
  needed: boolean;
  /** Saving was tried without what is needed. */
  lacking: boolean;
  labels: Record<"nextWhat" | "nextDay" | "nextPerson" | "removeNext", string>;
  people: readonly PickerPerson[];
  /** Whose names are known. */
  known: readonly PickerPerson[];
  peopleLabels?: PeoplePickerProps["labels"] | undefined;
  load: (request: AsyncOptionsRequest) => Promise<AsyncOptionsPage<PickerPerson>>;
  onPeople: (people: readonly PickerPerson[]) => void;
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
  known,
  peopleLabels,
  load,
  onPeople,
  size,
  disabled,
  locale,
  timeZone,
  dateLabels,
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
          labels={dateLabels}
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
          knownPeople={known}
          labels={peopleLabels}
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

export interface ContactLogWhenProps extends SharedProps {
  /** In milliseconds. Nothing is the time of saving. */
  at: number | undefined;
  minutes: number | undefined;
  labels: Record<"when" | "now" | "minutes", string>;
  onChange: (patch: { at?: number | undefined; minutes?: number | undefined }) => void;
}

/** When the contact of a Contact Log was, and how long. */
export function ContactLogWhen({
  at,
  minutes,
  labels,
  size,
  disabled,
  locale,
  timeZone,
  dateLabels,
  onChange,
}: ContactLogWhenProps) {
  return (
    <div data-slot="contact-log-line" className="flex flex-wrap gap-3">
      <Field className="min-w-0 flex-auto" validationMode="onBlur">
        <FieldLabel>{labels.when}</FieldLabel>
        <DateTextInput
          withTime
          bias="past"
          size={size}
          placeholder={labels.now}
          locale={locale}
          timeZone={timeZone}
          labels={dateLabels}
          disabled={disabled}
          value={at === undefined ? null : toWallTime(at, timeZone)}
          onValueChange={(typed) =>
            onChange({
              at: typed
                ? Date.parse(toInstant(typed.includes("T") ? typed : `${typed}T00:00`, timeZone))
                : undefined,
            })
          }
        />
        <FieldError />
      </Field>
      <Field className="min-w-0 flex-auto" validationMode="onBlur">
        <FieldLabel>{labels.minutes}</FieldLabel>
        <DurationField
          unit="minute"
          units={["minute"]}
          size={size}
          locale={locale}
          disabled={disabled}
          value={minutes ?? null}
          onValueChange={(length) => onChange({ minutes: length ?? undefined })}
        />
        <FieldError />
      </Field>
    </div>
  );
}
