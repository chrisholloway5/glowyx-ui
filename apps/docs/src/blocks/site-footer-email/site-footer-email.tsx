import { cn } from "cn";
import {
  CopyButton,
  FitText,
  Link,
  LocalTime,
  SiteFooter,
  SiteFooterBar,
  SiteFooterLink,
  type SiteFooterProps,
  Status,
} from "glowyx-ui";
import type { ReactNode } from "react";
import {
  type FooterFacts,
  availability as ourAvailability,
  email as ourEmail,
  facts as ourFacts,
  labels as ourLabels,
  legal as ourLegal,
  locale as ourLocale,
  place as ourPlace,
  text,
} from "./site-footer-email-data";

export interface SiteFooterEmailProps extends Omit<SiteFooterProps, "title" | "children"> {
  /** The level of the title. The names of the facts are one below. */
  headingLevel?: 2 | 3 | 4 | 5;
  /** `inverse` is a dark ground in both modes. */
  tone?: "default" | "inverse";
  /** One sentence on what people may write about. */
  title?: ReactNode;
  email?: string;
  availability?: { text: string; isFree: boolean } | null;
  place?: { name: string; timeZone: string } | null;
  facts?: readonly FooterFacts[];
  rights?: ReactNode;
  legal?: readonly { label: string; href: string }[];
  locale?: string;
  labels?: Partial<typeof ourLabels>;
}

/** The end of a website with one aim: that somebody writes. The address is as large as the page allows. */
export function SiteFooterEmail({
  headingLevel = 2,
  tone = "default",
  title = text.title,
  email = ourEmail,
  availability = ourAvailability,
  place = ourPlace,
  facts = ourFacts,
  rights = text.rights,
  legal = ourLegal,
  locale = ourLocale,
  labels: ownLabels,
  className,
  ...props
}: SiteFooterEmailProps) {
  const labels = { ...ourLabels, ...ownLabels };
  const Title = `h${headingLevel}` as "h2";
  const Heading = `h${headingLevel + 1}` as "h3";
  // On a phone a long one may break behind the @, and it is copied without a space there.
  const at = email.lastIndexOf("@") + 1;
  // One side of the @ is then wider than a phone at the least size. Chrome would let it grow past the edge all the same.
  const breaks = Math.max(at, email.length - at) > 24;

  return (
    <SiteFooter
      variant={tone === "inverse" ? "plain" : "line"}
      {...props}
      className={cn(
        tone === "inverse" && "dark bg-card text-foreground [print-color-adjust:exact]",
        className,
      )}
    >
      <div className="@container">
        {(availability || place) && (
          <div className="mb-10 flex flex-wrap items-center justify-between gap-x-8 gap-y-2 text-sm @2xl:mb-16">
            {availability && (
              <Status tone={availability.isFree ? "success" : "default"}>
                {availability.text}
              </Status>
            )}
            {place && (
              <p className="wrap-anywhere flex min-w-0 flex-wrap gap-x-2 text-muted-foreground">
                {place.name}
                <LocalTime
                  live
                  timeZone={place.timeZone}
                  showZone="never"
                  locale={locale}
                  className="text-foreground tabular-nums"
                />
              </p>
            )}
          </div>
        )}
        {title && (
          <Title className="max-w-[34ch] text-balance text-lg text-muted-foreground leading-snug @2xl:text-2xl">
            {title}
          </Title>
        )}
        <FitText
          min={20}
          max={150}
          className={cn("mt-4 @2xl:mt-6", breaks && "@max-lg:*:[text-fit:none]")}
        >
          <a
            href={`mailto:${email}`}
            translate="no"
            className="rounded-sm text-foreground decoration-[0.04em] underline-offset-[0.14em] transition-colors duration-150 hover:text-primary hover:underline focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring motion-reduce:transition-none"
          >
            {email.slice(0, at)}
            <wbr />
            {email.slice(at)}
          </a>
        </FitText>
        <CopyButton
          value={email}
          label={labels.copy}
          copiedLabel={labels.copied}
          errorLabel={labels.notCopied}
          showLabel
          variant="outline"
          className="mt-6 @max-2xl:w-full @2xl:mt-8"
        />
        {facts.length > 0 && (
          <div className="mt-14 grid grid-cols-1 gap-x-10 gap-y-7 border-border border-t pt-8 @2xl:mt-20 @2xl:grid-cols-[repeat(auto-fit,minmax(9rem,1fr))]">
            {facts.map(({ heading, lines }) => (
              <div
                key={heading}
                className="grid min-w-0 grid-cols-[minmax(0,2fr)_minmax(0,3fr)] gap-x-4 gap-y-2 @2xl:block"
              >
                <Heading className="text-muted-foreground text-sm leading-6">{heading}</Heading>
                <ul className="m-0 list-none p-0 leading-7 @2xl:mt-2">
                  {lines.map(({ text: words, href, external }) => (
                    <li key={words} className="wrap-break-word">
                      {href ? (
                        <Link
                          href={href}
                          variant="quiet"
                          tone="default"
                          newTab={external}
                          newTabLabel={labels.newTab}
                        >
                          {words}
                        </Link>
                      ) : (
                        words
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        )}
      </div>
      <SiteFooterBar className="mt-10 @2xl:mt-14">
        <p>{rights}</p>
        {legal.map(({ label, href }) => (
          <SiteFooterLink key={label} href={href}>
            {label}
          </SiteFooterLink>
        ))}
      </SiteFooterBar>
    </SiteFooter>
  );
}
