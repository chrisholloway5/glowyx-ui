"use client";

import { zodResolver } from "@hookform/resolvers/zod";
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
import { Controller, useForm } from "react-hook-form";
import { book } from "@/app/actions";
import { type Booking, booking, workshops } from "@/lib/booking";

export function BookingForm() {
  const { register, control, handleSubmit, formState } = useForm({
    resolver: zodResolver(booking),
    defaultValues: { email: "", seats: 1 },
  });
  const { submit, pending, errors, message, done } = useFormSubmit((values: Booking) =>
    book(values),
  );
  const { email } = formState.errors;

  return (
    <Form errors={errors} onSubmit={handleSubmit(submit)} className="max-w-sm">
      <Field name="email" invalid={!!email}>
        <FieldLabel>Email</FieldLabel>
        <Input inputMode="email" autoComplete="email" {...register("email")} />
        <FieldError>{email?.message}</FieldError>
      </Field>
      <Controller
        name="workshop"
        control={control}
        render={({ field, fieldState }) => (
          <Field name={field.name} invalid={fieldState.invalid}>
            <FieldLabel>Workshop</FieldLabel>
            <Select value={field.value ?? null} onValueChange={field.onChange}>
              <SelectTrigger ref={field.ref} onBlur={field.onBlur}>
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
            <FieldError>{fieldState.error?.message}</FieldError>
          </Field>
        )}
      />
      <Controller
        name="seats"
        control={control}
        render={({ field, fieldState }) => (
          <Field name={field.name} invalid={fieldState.invalid}>
            <FieldLabel>Seats</FieldLabel>
            <NumberField
              value={field.value}
              onValueChange={field.onChange}
              onBlur={field.onBlur}
              inputRef={field.ref}
            />
            <FieldError>{fieldState.error?.message}</FieldError>
          </Field>
        )}
      />
      <Controller
        name="terms"
        control={control}
        render={({ field, fieldState }) => (
          <Field name={field.name} invalid={fieldState.invalid}>
            <FieldLabel>
              <Checkbox
                checked={field.value ?? false}
                onCheckedChange={field.onChange}
                onBlur={field.onBlur}
                inputRef={field.ref}
              />
              I accept the terms
            </FieldLabel>
            <FieldError>{fieldState.error?.message}</FieldError>
          </Field>
        )}
      />
      <Button type="submit" loading={pending}>
        Book
      </Button>
      <p role="status">{done ? "You’re booked." : message}</p>
    </Form>
  );
}
