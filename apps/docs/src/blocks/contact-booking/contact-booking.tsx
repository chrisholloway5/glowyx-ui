import {
  type InstantLike,
  Link,
  PersonMedia,
  PersonName,
  PersonRole,
  Section,
  SectionDescription,
  SectionHeader,
  type SectionProps,
  SectionTitle,
} from "glowyx-ui";
import type { ReactNode } from "react";
import {
  facts as ourFacts,
  host as ourHost,
  labels as ourLabels,
  other as ourOther,
  type TalkWay,
  text,
} from "./contact-booking-data";
import { ContactBookingForm } from "./contact-booking-form";

export interface ContactBookingProps extends Omit<SectionProps, "title" | "children"> {
  title?: ReactNode;
  description?: ReactNode;
  /** With whom. */
  host?: typeof ourHost;
  facts?: readonly { label: ReactNode; text: ReactNode }[];
  /** Another way to you, for whom no time suits. */
  other?: { text: string; label: string; href: string } | null;
  /** All free times as ISO texts, where your server knows them. Else the form asks for them by itself. */
  times?: readonly string[] | null;
  /** The time on your server, for a page that is made for each visit: the days stand in its HTML then. */
  now?: InstantLike;
  /** How long it takes, in minutes. */
  duration?: number;
  /** Your own clock, and the place that people know it by. */
  home?: { timeZone: string; place: string };
  ways?: readonly TalkWay[];
  /** A form of your own in place of ours, or ours with a `book` of its own. */
  form?: ReactNode;
  locale?: string;
  labels?: Partial<typeof ourLabels>;
}

/** Books a talk: with whom and what for on one side, a free time and a short form on the other. */
export function ContactBooking({
  title = text.title,
  description = text.description,
  host = ourHost,
  facts = ourFacts,
  other = ourOther,
  times,
  now,
  duration,
  home,
  ways,
  form,
  locale,
  labels,
  ...props
}: ContactBookingProps) {
  return (
    <Section {...props}>
      <SectionHeader
        layout="split"
        className="@5xl/section:grid-cols-[minmax(0,calc(41.667%-1.167rem))_minmax(0,1fr)] @5xl/section:gap-x-8"
      >
        <SectionTitle>{title}</SectionTitle>
        {description && <SectionDescription>{description}</SectionDescription>}
      </SectionHeader>
      <div className="grid grid-cols-1 gap-x-8 gap-y-10 border-foreground border-t pt-8 @5xl:grid-cols-[minmax(0,calc(41.667%-1.167rem))_minmax(0,1fr)]">
        {(host || facts.length > 0 || other) && (
          <div className="flex min-w-0 flex-col gap-6 @5xl:pe-8">
            {host && (
              <div className="flex min-w-0 items-center gap-4">
                <PersonMedia person={host} ratio="1/1" className="w-20 shrink-0" />
                <div className="min-w-0">
                  <PersonName person={host} headingLevel={null} className="wrap-anywhere" />
                  <PersonRole person={host} className="wrap-anywhere" />
                </div>
              </div>
            )}
            {facts.length > 0 && (
              <dl className="border-border border-b">
                {facts.map(({ label, text: words }, at) => (
                  <div
                    // biome-ignore lint/suspicious/noArrayIndexKey: facts have no other name, and never move
                    key={at}
                    className="flex flex-wrap items-baseline justify-between gap-x-6 border-border border-t py-3"
                  >
                    <dt className="min-w-0 text-muted-foreground text-sm">{label}</dt>
                    <dd className="min-w-0 text-pretty font-medium">{words}</dd>
                  </div>
                ))}
              </dl>
            )}
            {other && (
              <p className="text-pretty text-muted-foreground">
                {other.text} <Link href={other.href}>{other.label}</Link>
              </p>
            )}
          </div>
        )}
        <div className="min-w-0 @5xl:col-start-2">
          {form ?? (
            <>
              <noscript>
                <p className="text-pretty">{labels?.noScript ?? ourLabels.noScript}</p>
              </noscript>
              <div className="noscript:hidden">
                <ContactBookingForm
                  host={host?.name}
                  headingLevel={((props.headingLevel ?? 2) + 1) as 3}
                  {...{ times, now, duration, home, ways, locale, labels }}
                />
              </div>
            </>
          )}
        </div>
      </div>
    </Section>
  );
}
