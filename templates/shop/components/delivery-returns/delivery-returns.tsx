import { cn } from "cn";
import {
  buttonVariants,
  Link,
  Section,
  SectionDescription,
  SectionHeader,
  type SectionProps,
  SectionTitle,
} from "glowyx-ui";
import type { ReactNode } from "react";
import {
  contact as ourContact,
  deliveryNote as ourDeliveryNote,
  exceptions as ourExceptions,
  labels as ourLabels,
  locale as ourLocale,
  returnDays as ourReturnDays,
  start as ourStart,
  steps as ourSteps,
  text,
} from "./delivery-returns-data";
import { DeliveryReturnsWays, type DeliveryReturnsWaysProps } from "./delivery-returns-ways";

export interface DeliveryReturnsProps
  extends Omit<SectionProps, "title" | "children">,
    Omit<DeliveryReturnsWaysProps, "placeLevel"> {
  title?: ReactNode;
  description?: ReactNode;
  /** One line below the prices. */
  deliveryNote?: ReactNode;
  /** How many days people have to send something back. */
  returnDays?: number;
  steps?: readonly { title: string; text: string }[];
  /** What can't be sent back. */
  exceptions?: readonly string[];
  /** Where a return begins. */
  start?: { label: string; href: string } | null;
  contact?: { text: string; label: string; href: string } | null;
}

/** What sending costs, how long it takes, and how to send something back: before anybody buys. */
export function DeliveryReturns({
  title = text.title,
  description = text.description,
  deliveryNote = ourDeliveryNote,
  returnDays = ourReturnDays,
  steps = ourSteps,
  exceptions = ourExceptions,
  start = ourStart,
  contact = ourContact,
  headingLevel = 2,
  // What the part in the browser takes. It has the samples by itself, so they aren't sent twice.
  look,
  places,
  defaultPlace,
  onPlaceChange,
  currency,
  locale,
  labels: ownLabels,
  ...props
}: DeliveryReturnsProps) {
  const labels = { ...ourLabels, ...ownLabels };
  const Heading = `h${Math.min(headingLevel + 1, 6)}` as "h3";
  const Below = `h${Math.min(headingLevel + 2, 6)}` as "h4";
  const heading = "m-0 mb-6 font-semibold text-xl tracking-tight wrap-anywhere";

  return (
    <Section headingLevel={headingLevel} {...props}>
      <SectionHeader>
        <SectionTitle>{title}</SectionTitle>
        {description && <SectionDescription>{description}</SectionDescription>}
      </SectionHeader>
      <div className="grid grid-cols-1 gap-x-16 gap-y-14 @4xl:grid-cols-2">
        <div className="min-w-0">
          <Heading className={heading}>{labels.delivery}</Heading>
          <DeliveryReturnsWays
            {...{ look, places, defaultPlace, onPlaceChange, currency, locale }}
            labels={ownLabels}
            placeLevel={Math.min(headingLevel + 2, 6) as 4}
          />
          {deliveryNote && (
            <p className="m-0 mt-2 text-muted-foreground text-sm leading-6">{deliveryNote}</p>
          )}
        </div>
        <div className="min-w-0">
          <Heading className={heading}>{labels.returns}</Heading>
          <p className="m-0 mb-6">
            <span
              className="block font-semibold text-4xl tracking-tight tabular-nums"
              suppressHydrationWarning
            >
              {labels.returnDays(new Intl.NumberFormat(locale ?? ourLocale).format(returnDays))}
            </span>{" "}
            <span className="mt-1 block text-muted-foreground">{labels.returnNote}</span>
          </p>
          {steps.length > 0 && (
            <ol className="m-0 grid list-none grid-cols-1 gap-5 p-0">
              {steps.map((step, at) => (
                <li key={step.title} className="flex min-w-0 gap-4">
                  <span
                    aria-hidden="true"
                    className="flex size-8 shrink-0 items-center justify-center rounded-full border border-border font-semibold text-sm tabular-nums"
                    suppressHydrationWarning
                  >
                    {new Intl.NumberFormat(locale ?? ourLocale).format(at + 1)}
                  </span>
                  <span className="min-w-0 pt-1 wrap-anywhere">
                    <span className="block font-medium">{step.title}</span>{" "}
                    <span className="block text-muted-foreground text-sm leading-6">
                      {step.text}
                    </span>
                  </span>
                </li>
              ))}
            </ol>
          )}
          {start && (
            <a
              href={start.href}
              className={cn(
                buttonVariants({ variant: "outline" }),
                "mt-6 h-auto min-h-10 min-w-0 max-w-full shrink whitespace-normal wrap-anywhere py-1.5 @max-3xs:px-2",
              )}
            >
              <span className="min-w-0">{start.label}</span>
            </a>
          )}
          {exceptions.length > 0 && (
            <div className="mt-8 border-border border-t pt-5">
              <Below className="m-0 mb-2 font-medium text-sm">{labels.exceptions}</Below>
              <ul className="m-0 list-disc ps-5 text-muted-foreground text-sm leading-6 wrap-anywhere">
                {exceptions.map((one) => (
                  <li key={one}>{one}</li>
                ))}
              </ul>
            </div>
          )}
          {contact && (
            <p className="m-0 mt-5 text-sm leading-6">
              {contact.text}{" "}
              <Link href={contact.href} tone="default">
                {contact.label}
              </Link>
            </p>
          )}
        </div>
      </div>
    </Section>
  );
}
