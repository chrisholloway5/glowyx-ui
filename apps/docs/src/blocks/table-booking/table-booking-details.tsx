"use client";

import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
  Form,
  InlineMessage,
  Input,
  Link,
  ResponsiveDialogBody,
  ResponsiveDialogFooter,
  StatusButton,
  Textarea,
} from "glowyx-ui";
import type { ReactNode } from "react";
import type { labels as ourLabels, phone as ourPhone } from "./table-booking-data";

/** Who comes, as they typed it. */
export interface BookingGuest {
  name: string;
  phone: string;
  /** An allergy, a high chair. `""` for none. */
  wishes: string;
}

export const nobody: BookingGuest = { name: "", phone: "", wishes: "" };

/** The telephone of the restaurant, which stands in every state. */
export function RingLine({ text, phone }: { text: string; phone: typeof ourPhone }) {
  return (
    phone && (
      <p className="wrap-anywhere m-0 text-muted-foreground text-sm">
        {text}{" "}
        <Link href={phone.href} tone="default" className="whitespace-nowrap">
          <bdi dir="ltr">{phone.label}</bdi>
        </Link>
      </p>
    )
  );
}

export interface TableBookingDetailsProps {
  guest: BookingGuest;
  onGuestChange: (guest: BookingGuest) => void;
  onSend: () => void;
  isSending: boolean;
  /** Why it didn't work, or that it takes long. */
  message: string | undefined;
  /** What the button says. */
  send: string;
  phone: typeof ourPhone;
  labels: typeof ourLabels;
  /** Inside the sheet of a phone, whose foot stays in sight. */
  inSheet: boolean;
  isSample: boolean;
  /** What stands before the fields: the terms. */
  children?: ReactNode;
}

/** Name, telephone and wishes. The desk keeps what is typed, so that nothing is lost when a table is. */
export function TableBookingDetails({
  guest,
  onGuestChange,
  onSend,
  isSending,
  message,
  send,
  phone,
  labels,
  inSheet,
  isSample,
  children,
}: TableBookingDetailsProps) {
  const Body = inSheet ? ResponsiveDialogBody : "div";
  const Foot = inSheet ? ResponsiveDialogFooter : "div";
  return (
    <Form
      className={inSheet ? "contents" : "grid min-w-0 grid-cols-1 gap-5"}
      onSubmit={(event) => {
        event.preventDefault();
        if (!isSending) onSend();
      }}
    >
      <Body className="grid min-w-0 grid-cols-1 content-start gap-4">
        {children}
        <Field name="name">
          <FieldLabel>{labels.name}</FieldLabel>
          <Input
            required
            autoComplete="name"
            value={guest.name}
            onValueChange={(name) => onGuestChange({ ...guest, name })}
          />
          <FieldError>{labels.nameMissing}</FieldError>
        </Field>
        <Field
          name="phone"
          validate={(value) => {
            const digits = String(value ?? "").replace(/\D/g, "").length;
            return digits > 0 && digits < 6 ? labels.phoneShort : null;
          }}
        >
          <FieldLabel>{labels.phone}</FieldLabel>
          <Input
            required
            type="tel"
            autoComplete="tel"
            value={guest.phone}
            onValueChange={(number) => onGuestChange({ ...guest, phone: number })}
          />
          <FieldDescription>{labels.phoneWhy}</FieldDescription>
          <FieldError match="valueMissing">{labels.phoneMissing}</FieldError>
          <FieldError match="customError" />
        </Field>
        <Field name="wishes">
          <FieldLabel>
            {labels.wishes}{" "}
            <span className="font-normal text-muted-foreground">({labels.optional})</span>
          </FieldLabel>
          <Textarea
            rows={2}
            value={guest.wishes}
            onChange={(event) => onGuestChange({ ...guest, wishes: event.currentTarget.value })}
          />
          <FieldDescription>{labels.wishesWhy}</FieldDescription>
        </Field>
      </Body>
      <Foot className="grid min-w-0 grid-cols-1 gap-3">
        <StatusButton
          type="submit"
          size="lg"
          status={isSending ? "pending" : "idle"}
          pendingLabel={labels.sending}
          className="h-auto min-h-11 w-full whitespace-normal py-2"
        >
          {send}
        </StatusButton>
        <InlineMessage
          tone={isSending ? "warning" : "error"}
          toneLabel={null}
          live="polite"
          className="empty:-mt-3"
        >
          {message}
        </InlineMessage>
        {isSample && <p className="m-0 text-muted-foreground text-xs/5">{labels.sample}</p>}
        {(inSheet || message) && <RingLine text={labels.ring} phone={phone} />}
      </Foot>
    </Form>
  );
}
