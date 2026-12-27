"use client";

import {
  Button,
  Checkbox,
  Field,
  FieldError,
  FieldLabel,
  Form,
  Input,
  NumberField,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  useFormSubmit,
} from "glowyx-ui";
import { book } from "@/app/actions";
import { check, workshops } from "@/lib/booking";

export function BookingForm() {
  const { submit, pending, errors, message, done } = useFormSubmit((values) => book(values));

  return (
    <Form errors={errors} onFormSubmit={submit} className="max-w-sm">
      <Field name="email" validate={check("email")}>
        <FieldLabel>Email</FieldLabel>
        <Input inputMode="email" autoComplete="email" />
        <FieldError />
      </Field>
      <Field name="workshop" validate={check("workshop")}>
        <FieldLabel>Workshop</FieldLabel>
        <Select>
          <SelectTrigger>
            <SelectValue placeholder="Choose one" />
          </SelectTrigger>
          <SelectContent>
            {workshops.map((workshop) => (
              <SelectItem key={workshop} value={workshop}>
                {workshop}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <FieldError />
      </Field>
      <Field name="seats" validate={check("seats")}>
        <FieldLabel>Seats</FieldLabel>
        <NumberField defaultValue={1} />
        <FieldError />
      </Field>
      <Field name="terms" validate={check("terms")}>
        <FieldLabel>
          <Checkbox /> I accept the terms
        </FieldLabel>
        <FieldError />
      </Field>
      <Button type="submit" loading={pending}>
        Book
      </Button>
      <p role="status">{done ? "You’re booked." : message}</p>
    </Form>
  );
}
