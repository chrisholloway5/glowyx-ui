import { cn } from "cn";
import {
  formatDate,
  LinkArea,
  LinkOverlay,
  type PlainDate,
  Section,
  SectionDescription,
  SectionHeader,
  SectionItemTitle,
  type SectionProps,
  SectionTitle,
} from "glowyx-ui";
import type { ReactNode } from "react";
import {
  type LastLetter,
  earlier as ourEarlier,
  first as ourFirst,
  labels as ourLabels,
  latest as ourLatest,
  locale as ourLocale,
  privacyHref as ourPrivacyHref,
  type SentLetter,
  text,
} from "./newsletter-preview-data";
import { NewsletterPreviewForm } from "./newsletter-preview-form";

export interface NewsletterPreviewProps extends Omit<SectionProps, "title" | "children"> {
  title?: ReactNode;
  description?: ReactNode;
  latest?: LastLetter | null;
  earlier?: readonly SentLetter[];
  first?: PlainDate | null;
  note?: ReactNode;
  privacyHref?: string | null;
  /** Where the browser sends an address without a script. */
  action?: string;
  locale?: string;
  labels?: Partial<typeof ourLabels>;
}

/**
 * The end of a letter that is longer than its sheet. 100% is the height of the letter: one that fits has
 * its fade far below its last line, and is black all the way.
 */
const fade =
  "[--past:max(0px,(22.75rem-100%+1px)*999)] [mask-image:linear-gradient(to_bottom,#000_calc(14.75rem+var(--past)),transparent_calc(22.75rem+var(--past)))] @2xl:[--past:max(0px,(33.25rem-100%+1px)*999)] @2xl:[mask-image:linear-gradient(to_bottom,#000_calc(22.25rem+var(--past)),transparent_calc(33.25rem+var(--past)))] forced-colors:[mask-image:none]";

/** The field for a letter beside the last one that went out, as text on a sheet, and the ones before it below. */
export function NewsletterPreview({
  title = text.title,
  description = text.description,
  latest = ourLatest,
  earlier = ourEarlier,
  first = ourFirst,
  note = text.note,
  privacyHref = ourPrivacyHref,
  action,
  locale = ourLocale,
  labels: ownLabels,
  ...props
}: NewsletterPreviewProps) {
  const labels = { ...ourLabels, ...ownLabels };
  const day = (date: PlainDate, long = false) => (
    <time dateTime={date} dir="auto" suppressHydrationWarning>
      {formatDate(date, { locale, dateStyle: long ? "long" : "medium" })}
    </time>
  );

  return (
    <Section {...props}>
      <div
        className={cn(
          "grid grid-cols-1 gap-y-10",
          latest &&
            "@5xl:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] @5xl:grid-rows-[auto_1fr] @5xl:gap-x-20 @5xl:gap-y-12",
        )}
      >
        <div className="min-w-0 max-w-xl @5xl:pt-6">
          <SectionHeader className="mb-6">
            <SectionTitle>{title}</SectionTitle>
            {description && <SectionDescription>{description}</SectionDescription>}
          </SectionHeader>
          <NewsletterPreviewForm
            note={note}
            privacyHref={privacyHref ?? undefined}
            action={action}
            labels={ownLabels}
          />
          {!latest && first && (
            <p className="mt-8 border-foreground border-t-2 pt-3 text-pretty text-muted-foreground">
              {labels.first(formatDate(first, { locale, dateStyle: "long" }))}
            </p>
          )}
        </div>

        {latest && (
          <div className="relative min-w-0 @5xl:row-span-2 @5xl:self-start">
            {/* The one before it lies underneath. */}
            {earlier.length > 0 && (
              <div
                aria-hidden="true"
                className="absolute inset-0 rounded-(--radius) border border-border bg-card @max-5xl:hidden @5xl:-rotate-1"
              />
            )}
            <LinkArea
              render={<article />}
              className="relative rounded-(--radius) border border-border bg-card text-card-foreground shadow-lg @5xl:rotate-[1.5deg]"
            >
              <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 border-border border-b px-5 py-4 text-muted-foreground text-sm @2xl:px-10">
                <p className="min-w-0 font-medium text-foreground">{labels.letter}</p>
                <p className="min-w-0 tabular-nums">
                  {labels.number(latest.number)}, {day(latest.sent, true)}
                </p>
              </div>
              {/* It ends at a whole line, which is 1.75rem high. */}
              <div className="max-h-[22.75rem] overflow-clip @2xl:max-h-[33.25rem]">
                <div className={cn("px-5 pt-6 @2xl:px-10 @2xl:pt-8", fade)}>
                  <SectionItemTitle className="text-2xl/8 tracking-tight @2xl:text-3xl/9">
                    {latest.subject}
                  </SectionItemTitle>
                  {latest.from && (
                    <p className="mt-1 text-muted-foreground text-sm/6">{latest.from}</p>
                  )}
                  {latest.paragraphs.map((paragraph, at) => (
                    // biome-ignore lint/suspicious/noArrayIndexKey: a row of stars may stand there twice
                    <div key={`${at} ${paragraph}`}>
                      <p className="mt-4 text-pretty leading-7">{paragraph}</p>
                      {at === 1 && latest.picture && (
                        <div className="mt-5 aspect-5/2 overflow-clip rounded-[calc(var(--radius)/2)] bg-muted *:size-full *:object-cover">
                          {latest.picture}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
              <p className="px-5 pt-2 pb-5 @2xl:px-10 @2xl:pb-7">
                <LinkOverlay
                  href={latest.href}
                  className="font-medium underline underline-offset-4"
                >
                  {labels.open(latest.number)}
                </LinkOverlay>
              </p>
            </LinkArea>
          </div>
        )}

        {latest && earlier.length > 0 && (
          <div className="min-w-0 max-w-xl">
            <SectionItemTitle className="border-foreground border-t-2 pt-3 text-base/6">
              {labels.earlier}
            </SectionItemTitle>
            <ul className="m-0 mt-1 list-none p-0">
              {earlier.map(({ number, subject, sent, href }) => (
                <li
                  key={number}
                  className="group/letter relative grid grid-cols-[2rem_minmax(0,1fr)] items-baseline gap-x-3 border-border py-3 not-last:border-b @md:grid-cols-[2rem_minmax(0,1fr)_auto]"
                >
                  <span className="text-muted-foreground text-sm tabular-nums">{number}</span>
                  <a
                    href={href}
                    className="text-pretty text-foreground underline-offset-4 after:absolute after:inset-0 after:rounded-sm focus-visible:outline-hidden focus-visible:after:outline-(length:--glowyx-ring-width,3px) focus-visible:after:outline-ring group-hover/letter:underline"
                  >
                    {subject}
                  </a>
                  <span className="text-muted-foreground text-sm tabular-nums @max-md:col-start-2">
                    {day(sent)}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </Section>
  );
}
