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
  PasswordField,
  SectionTitle,
} from "glowyx-ui";
import { type ReactNode, useEffect, useRef, useState } from "react";
import { labels as ourLabels } from "./order-confirmation-data";

/** What went wrong, or nothing. */
export type OrderConfirmationAnswer =
  Promise<{ error?: string | undefined } | undefined> | { error?: string | undefined } | undefined;

/** The title. It takes the focus when the checkout led here without loading a page. */
export function OrderConfirmationTitle({
  focus,
  children,
}: {
  focus: boolean;
  children: ReactNode;
}) {
  const title = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    if (focus) title.current?.focus({ preventScroll: true });
  }, [focus]);
  return (
    <SectionTitle
      ref={title}
      size="sm"
      tabIndex={focus ? -1 : undefined}
      className="rounded-md wrap-anywhere focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring focus-visible:ring-offset-4 focus-visible:ring-offset-background"
    >
      {children}
    </SectionTitle>
  );
}

/** Runs what may be a request, and gives back what to say when it didn't work. */
async function ask(run: () => OrderConfirmationAnswer, failed: string) {
  try {
    return (await run())?.error;
  } catch (error) {
    console.error(error);
    return failed;
  }
}

const isEmail = (text: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(text);

interface EmailProps {
  email: string;
  /** Tells the page which one it is now. */
  onChanged: (email: string) => void;
  /** `null` when it can't be changed any more. */
  onChange: ((email: string) => OrderConfirmationAnswer) | null | undefined;
  labels: Partial<typeof ourLabels.email> | undefined;
}

/** Where the confirmation goes, written out: a mistyped address is the usual reason why none comes. */
export function OrderConfirmationEmail({ email, onChanged, onChange, labels: own }: EmailProps) {
  const labels = { ...ourLabels.email, ...own };
  const [isOpen, setOpen] = useState(false);
  const [isBusy, setBusy] = useState(false);
  const [error, setError] = useState<string>();
  const [done, setDone] = useState("");
  const opener = useRef<HTMLButtonElement>(null);
  const field = useRef<HTMLInputElement>(null);
  const wasOpen = useRef(false);
  useEffect(() => {
    if (isOpen) {
      field.current?.focus();
      field.current?.select();
    } else if (wasOpen.current) opener.current?.focus();
    wasOpen.current = isOpen;
  }, [isOpen]);

  const save = async (next: string) => {
    if (isBusy) return;
    setBusy(true);
    setError(undefined);
    const wrong = await ask(
      () => (onChange ? onChange(next) : { error: labels.sample }),
      labels.failed,
    );
    setBusy(false);
    if (wrong) return setError(wrong);
    onChanged(next);
    setDone(labels.done(next));
    setOpen(false);
  };

  return (
    <div className="min-w-0 rounded-xl bg-muted p-5 @lg/section:px-6 @max-[14rem]/section:px-3">
      <p className="m-0 wrap-anywhere">
        {labels.sent} <bdi className="font-medium">{email}</bdi>
      </p>
      {onChange === null ? null : isOpen ? (
        <Form
          noValidate
          errors={error ? { email: error } : undefined}
          onFormSubmit={(values) => save(String(values.email).trim())}
          className="mt-3 flex flex-col items-start gap-3"
        >
          <Field
            name="email"
            className="w-full max-w-sm"
            validate={(value) => {
              const text = String(value ?? "").trim();
              return text ? (isEmail(text) ? null : labels.wrong) : labels.missing;
            }}
          >
            <FieldLabel>{labels.label}</FieldLabel>
            <Input ref={field} type="email" autoComplete="email" defaultValue={email} />
            <FieldError />
          </Field>
          <div className="flex flex-wrap gap-2">
            <Button
              type="submit"
              loading={isBusy}
              className="h-auto min-h-10 whitespace-normal py-1.5"
            >
              {labels.save}
            </Button>
            <Button
              variant="ghost"
              className="h-auto min-h-10 whitespace-normal py-1.5"
              onClick={() => {
                setError(undefined);
                setOpen(false);
              }}
            >
              {labels.cancel}
            </Button>
          </div>
        </Form>
      ) : (
        <Button
          ref={opener}
          variant="link"
          className="h-auto min-h-6 max-w-full whitespace-normal px-0 text-start"
          onClick={() => {
            setDone("");
            setOpen(true);
          }}
        >
          {labels.change}
        </Button>
      )}
      <InlineMessage tone="success" live="polite" className="mt-1">
        {done}
      </InlineMessage>
    </div>
  );
}

interface AccountProps {
  email: string;
  length: number;
  onCreate: ((password: string) => OrderConfirmationAnswer) | undefined;
  headingLevel: 2;
  labels: Partial<typeof ourLabels.account> | undefined;
}

/** After the purchase and not before it: a password is all that is missing for an account. */
export function OrderConfirmationAccount(props: AccountProps) {
  const { email, length, onCreate, headingLevel } = props;
  const labels = { ...ourLabels.account, ...props.labels };
  const [isBusy, setBusy] = useState(false);
  const [error, setError] = useState<string>();
  const [isDone, setDone] = useState(false);
  const title = useRef<HTMLHeadingElement>(null);
  const Heading = `h${headingLevel}` as "h2";
  useEffect(() => {
    if (isDone) title.current?.focus();
  }, [isDone]);

  const save = async (password: string) => {
    if (isBusy) return;
    setBusy(true);
    setError(undefined);
    const wrong = await ask(
      () => (onCreate ? onCreate(password) : { error: labels.sample }),
      labels.failed,
    );
    setBusy(false);
    if (wrong) setError(wrong);
    else setDone(true);
  };

  return (
    <div className="min-w-0 border-border border-t pt-6">
      <Heading
        ref={title}
        tabIndex={isDone ? -1 : undefined}
        className="m-0 rounded-sm font-semibold text-base focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring"
      >
        {isDone ? labels.done : labels.title}
      </Heading>
      {!isDone && (
        <>
          <p className="m-0 mt-1 max-w-prose text-muted-foreground text-sm leading-6">
            {labels.text}
          </p>
          <Form
            noValidate
            errors={error ? { password: error } : undefined}
            onFormSubmit={(values) => save(String(values.password))}
            className="mt-4 flex flex-col items-start gap-3"
          >
            {/* For the browser's list of passwords, which has to know whose it is. */}
            <input type="email" autoComplete="username" value={email} readOnly hidden />
            <Field
              name="password"
              className="w-full max-w-sm"
              validate={(value) =>
                [...String(value ?? "")].length < length ? labels.short(length) : null
              }
            >
              <FieldLabel>{labels.password}</FieldLabel>
              <PasswordField autoComplete="new-password" labels={labels} />
              <FieldDescription>{labels.hint(length)}</FieldDescription>
              <FieldError />
            </Field>
            <Button
              type="submit"
              variant="outline"
              loading={isBusy}
              className="h-auto min-h-10 whitespace-normal py-1.5"
            >
              {labels.save}
            </Button>
          </Form>
        </>
      )}
    </div>
  );
}
