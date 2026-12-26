import { EmailField, Field, FieldDescription, FieldError, FieldLabel, Input } from "glowyx-ui";
import type { ReactNode } from "react";
import { guest as words } from "@/content/words";
import type { Guest } from "@/lib/server";

export interface GuestFieldsProps {
  /** What was known before, when a booking is moved. */
  value?: Partial<Guest>;
  /** What the address and the number are for. */
  emailWhy?: ReactNode;
  phoneWhy?: ReactNode;
}

/** Who it is for: the three fields of a booking and of an order. */
export function GuestFields({ value, emailWhy, phoneWhy }: GuestFieldsProps) {
  return (
    <>
      <Field name="name">
        <FieldLabel>{words.name}</FieldLabel>
        <Input required autoComplete="name" defaultValue={value?.name} />
        <FieldError>{words.nameMissing}</FieldError>
      </Field>
      <Field name="email">
        <FieldLabel>{words.email}</FieldLabel>
        <EmailField required autoComplete="email" defaultValue={value?.email} />
        {emailWhy && <FieldDescription>{emailWhy}</FieldDescription>}
        <FieldError match="valueMissing">{words.emailMissing}</FieldError>
        <FieldError match="customError" />
        <FieldError match="typeMismatch" />
      </Field>
      <Field name="phone">
        <FieldLabel>
          {words.phone}{" "}
          <span className="font-normal text-muted-foreground">({words.optional})</span>
        </FieldLabel>
        <Input type="tel" autoComplete="tel" defaultValue={value?.phone} />
        {phoneWhy && <FieldDescription>{phoneWhy}</FieldDescription>}
      </Field>
    </>
  );
}
