import { cn } from "cn";
import {
  formatDate,
  Link,
  Section,
  SectionDescription,
  type SectionProps,
  SectionTitle,
} from "glowyx-ui";
import type { ReactNode } from "react";
import {
  type LetterRhythm,
  type labels as OurLabels,
  labels as ourLabels,
  last as ourLast,
  locale as ourLocale,
  privacyHref as ourPrivacyHref,
  rhythm as ourRhythm,
  text,
} from "./newsletter-inline-data";
import { NewsletterInlineForm } from "./newsletter-inline-form";

export interface NewsletterInlineProps extends Omit<SectionProps, "title" | "children"> {
  /** A row between two lines, the same on a quiet ground, or all of it in one narrow column. */
  look?: "line" | "panel" | "centered";
  title?: ReactNode;
  description?: ReactNode;
  /** How often it comes, how long it is, and the day of the next one. */
  rhythm?: LetterRhythm;
  note?: ReactNode;
  /** A sentence to agree to, with a box that has to be ticked. */
  consent?: ReactNode;
  last?: { label: string; href: string } | null;
  privacyHref?: string | null;
  /** Where the browser sends an address without a script. */
  action?: string;
  locale?: string;
  labels?: Partial<typeof OurLabels>;
}

/** What comes, how often and on which day, and one field beside it. */
export function NewsletterInline({
  look = "line",
  title = text.title,
  description = text.description,
  rhythm = ourRhythm,
  note = text.note,
  consent = null,
  last = ourLast,
  privacyHref = ourPrivacyHref,
  action,
  locale = ourLocale,
  labels: ownLabels,
  ...props
}: NewsletterInlineProps) {
  const labels = { ...ourLabels, ...ownLabels };
  const { often, length, next } = rhythm;
  const isCentered = look === "centered";
  const part = (parts: Intl.DateTimeFormatOptions) => next && formatDate(next, { locale, parts });

  return (
    <Section spacing="sm" {...props}>
      <div
        className={cn(
          "grid grid-cols-1 gap-x-12 gap-y-6",
          look === "line" && "border-border border-y py-8 @5xl:py-10",
          look === "panel" &&
            "rounded-(--radius) bg-muted px-5 py-8 @2xl:px-8 @5xl:px-12 @5xl:py-12",
          isCentered
            ? "mx-auto max-w-lg"
            : "@4xl:grid-cols-[minmax(0,1fr)_minmax(0,24rem)] @4xl:items-center",
        )}
      >
        <div
          className={cn(
            "grid min-w-0 grid-cols-1 gap-x-8 gap-y-5",
            next && "@md:grid-cols-[5.5rem_minmax(0,1fr)]",
          )}
        >
          {next && (
            // A leaf of a calendar, and on a phone a strip of one. It is told as one date.
            <p className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-3 self-start border-foreground border-t-2 pt-2 text-muted-foreground text-xs/4 @md:grid-cols-1 @md:text-center">
              <span className="sr-only">
                {labels.next}{" "}
                <time dateTime={next} suppressHydrationWarning>
                  {formatDate(next, { locale, dateStyle: "full" })}
                </time>
              </span>
              <span
                aria-hidden="true"
                className="self-end @max-md:col-start-2 @max-md:row-start-1"
                suppressHydrationWarning
              >
                {part({ weekday: "long" })}
              </span>
              <span
                aria-hidden="true"
                className="text-5xl/none text-foreground tabular-nums tracking-tight [font-family:var(--glowyx-font-heading,var(--font-heading,inherit))] [font-weight:var(--glowyx-heading-weight,700)] @max-md:row-span-2 @max-md:row-start-1 @md:text-6xl/[1.1]"
                suppressHydrationWarning
              >
                {part({ day: "numeric" })}
              </span>
              <span
                aria-hidden="true"
                className="self-start @max-md:col-start-2"
                suppressHydrationWarning
              >
                {part({ month: "long" })}
              </span>
            </p>
          )}
          <div className="min-w-0">
            <SectionTitle className="text-2xl/tight tracking-tight @5xl:text-3xl/tight">
              {title}
            </SectionTitle>
            {description && (
              <SectionDescription className="mt-2 text-base/6">{description}</SectionDescription>
            )}
            <p className="mt-3 flex flex-wrap gap-x-4 gap-y-1 wrap-anywhere text-sm/6 *:min-w-0">
              <span className="font-medium text-foreground">{often}</span>
              {length && <span className="text-muted-foreground">{length}</span>}
              {last && (
                <Link href={last.href} className="wrap-anywhere">
                  {last.label}
                </Link>
              )}
            </p>
          </div>
        </div>
        <NewsletterInlineForm
          note={note}
          consent={consent}
          privacyHref={privacyHref ?? undefined}
          action={action}
          labels={ownLabels}
        />
      </div>
    </Section>
  );
}
