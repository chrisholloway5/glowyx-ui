"use client";

import { cn } from "cn";
import {
  Button,
  buttonVariants,
  Field,
  FieldError,
  FieldLabel,
  Form,
  formatDate,
  Input,
  type InstantLike,
  type SectionProps,
  type TimeZoneId,
} from "glowyx-ui";
import { useEffect, useRef, useState } from "react";
import {
  labels as ourLabels,
  locale as ourLocale,
  now as ourNow,
  order as ourOrder,
  timeZone as ourTimeZone,
  type ReturnableOrder,
} from "./return-request-data";
import { ReturnRequestSteps, type ReturnRequestStepsProps } from "./return-request-steps";
import { returnedBefore } from "./return-request-sums";

type Labels = typeof ourLabels;

export interface ReturnRequestViewProps extends ReturnRequestStepsProps {
  /** The order that your server found for the one who asks. `null` asks for a number and an email. */
  order?: ReturnableOrder | null | undefined;
  /** Finds the order of somebody without an account. It gives back `{ error }` for one that there isn't. */
  onFind?:
    | ((question: {
        number: string;
        email: string;
      }) => Promise<{ order: ReturnableOrder } | { error: string }>)
    | undefined;
  /** The order's own page, with `{number}` in it. `null` leaves the way back out. */
  path?: string | null | undefined;
  now?: InstantLike | undefined;
  timeZone?: TimeZoneId | undefined;
  locale?: string | undefined;
  labels?: { [Name in keyof Labels]?: Labels[Name] } | undefined;
  headingLevel?: SectionProps["headingLevel"];
}

/** The order that goes back, or the form that finds it, or why nothing of it can go back. */
export function ReturnRequestView({
  order: given = ourOrder,
  onFind,
  path = "/orders/{number}",
  now = given === ourOrder ? ourNow : undefined,
  timeZone = ourTimeZone,
  locale = ourLocale,
  labels: ownLabels,
  headingLevel = 1,
  ...steps
}: ReturnRequestViewProps) {
  const labels = { ...ourLabels, ...ownLabels };
  const [found, setFound] = useState<ReturnableOrder>();
  /** The clock of the visitor, for a page without `now`. */
  const [opened] = useState(() => Date.now());
  const line = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    if (found) line.current?.focus();
  }, [found]);
  const order = given ?? found;
  if (!order) return <Find {...{ onFind, labels }} onFound={setFound} />;

  const { number, lines, shipments, status, returnBy } = order;
  const back = path?.replaceAll("{number}", encodeURIComponent(number)) ?? null;
  const before = returnedBefore(order);
  const hasArrived =
    status === "delivered" || shipments.some((parcel) => parcel.status === "delivered");
  const isEmpty =
    status === "cancelled" ||
    status === "returned" ||
    status === "refunded" ||
    lines.every(({ id, quantity }) => quantity - (before.get(id) ?? 0) <= 0);
  const Heading = `h${Math.min(headingLevel + 1, 6)}` as "h2";
  const until =
    returnBy &&
    formatDate(returnBy, { locale, parts: { day: "numeric", month: "long", year: "numeric" } });

  return (
    <>
      <p
        ref={line}
        tabIndex={-1}
        suppressHydrationWarning
        className="m-0 mb-6 text-muted-foreground wrap-anywhere focus:outline-hidden"
      >
        {labels.order(number)}
        {until && hasArrived && !isEmpty && <>. {labels.until(until)}</>}
      </p>
      <ReturnRequestSteps
        key={number}
        {...steps}
        {...{ order, timeZone, locale, labels, headingLevel }}
        back={back}
        now={now ?? opened}
        closed={
          (isEmpty || !hasArrived) && (
            <div className="rounded-xl border border-border bg-card p-6 text-card-foreground">
              <Heading className="m-0 font-semibold text-lg wrap-anywhere">
                {isEmpty ? labels.closed : labels.notArrived}
              </Heading>
              {!isEmpty && (
                <p className="m-0 mt-2 max-w-prose text-muted-foreground">
                  {labels.notArrivedText}
                </p>
              )}
              {back && (
                <a
                  href={back}
                  className={cn(
                    buttonVariants({ variant: "outline" }),
                    "mt-5 h-auto min-h-10 min-w-0 max-w-full shrink whitespace-normal wrap-anywhere py-1.5 text-center",
                  )}
                >
                  <span className="min-w-0">{labels.toOrder}</span>
                </a>
              )}
            </div>
          )
        }
      />
    </>
  );
}

/** Stands in until you hand in `onFind`. It is loaded when it is asked, so with yours the samples are never sent. */
const findSample = async (question: { number: string; email: string }) =>
  (await import("./return-request-sample")).findSample(question);

const isEmail = (text: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(text);
const textOf = (value: unknown) => String(value ?? "").trim();

interface FindProps extends Pick<ReturnRequestViewProps, "onFind"> {
  onFound: (order: ReturnableOrder) => void;
  labels: Labels;
}

/** For somebody without an account: the number, and the email that only its owner knows with it. */
function Find({ onFind = findSample, onFound, labels: { find: labels } }: FindProps) {
  const [isBusy, setBusy] = useState(false);
  const [error, setError] = useState<string>();
  const ask = async (number: string, email: string) => {
    if (isBusy) return;
    setBusy(true);
    setError(undefined);
    try {
      const answer = await onFind({ number, email });
      if ("order" in answer) return onFound(answer.order);
      setError(answer.error || labels.notFound(number));
    } catch (error) {
      console.error(error);
      setError(labels.failed);
    }
    setBusy(false);
  };
  return (
    <>
      <p className="m-0 mb-6 max-w-prose text-muted-foreground">{labels.text}</p>
      <Form
        noValidate
        errors={error ? { email: error } : undefined}
        onFormSubmit={(values) => ask(textOf(values.number), textOf(values.email))}
        className="flex w-full min-w-0 max-w-sm flex-col gap-5"
      >
        <Field name="number" validate={(value) => (textOf(value) ? null : labels.missingNumber)}>
          <FieldLabel>{labels.number}</FieldLabel>
          <Input autoComplete="off" autoCapitalize="characters" spellCheck={false} />
          <FieldError />
        </Field>
        <Field
          name="email"
          validate={(value) => {
            const text = textOf(value);
            return text ? (isEmail(text) ? null : labels.wrongEmail) : labels.missingEmail;
          }}
        >
          <FieldLabel>{labels.email}</FieldLabel>
          <Input type="email" autoComplete="email" />
          <FieldError />
        </Field>
        <Button type="submit" loading={isBusy} className="h-auto min-h-10 whitespace-normal py-1.5">
          {labels.find}
        </Button>
      </Form>
    </>
  );
}
