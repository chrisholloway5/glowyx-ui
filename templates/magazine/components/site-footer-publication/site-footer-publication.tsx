import { cn } from "cn";
import {
  buttonVariants,
  formatArticleDate,
  Link,
  SiteFooter,
  SiteFooterBar,
  SiteFooterLink,
  type SiteFooterProps,
  sortArticles,
  type Topic,
  textClasses,
} from "glowyx-ui";
import type { ReactNode } from "react";
import {
  type Correction,
  type FooterLink,
  type FooterPiece,
  action as ourAction,
  correction as ourCorrection,
  labels as ourLabels,
  legal as ourLegal,
  letter as ourLetter,
  locale as ourLocale,
  paper as ourPaper,
  pieces as ourPieces,
  privacyHref as ourPrivacyHref,
  topics as ourTopics,
  type PaperLinks,
  text,
} from "./site-footer-publication-data";
import { SiteFooterPublicationLetter } from "./site-footer-publication-letter";

export interface SiteFooterPublicationProps extends Omit<SiteFooterProps, "children"> {
  /** The level of its headings. */
  headingLevel?: 2 | 3 | 4 | 5 | 6;
  name?: ReactNode;
  motto?: ReactNode;
  /** Where the name leads. */
  home?: string;
  action?: FooterLink | null;
  pieces?: readonly FooterPiece[];
  /** The id of the piece that people have just read. It isn't offered again. */
  reading?: string;
  /** How many of the newest are shown. On a phone three of them are. */
  count?: number;
  /** The way to all pieces of a subject. */
  topics?: readonly Topic[];
  paper?: PaperLinks;
  correction?: Correction | null;
  letter?: boolean;
  letterTitle?: ReactNode;
  letterText?: ReactNode;
  letterNote?: ReactNode;
  /** Where the browser sends an address without a script. */
  letterAction?: string;
  privacyHref?: string | null;
  rights?: ReactNode;
  legal?: readonly FooterLink[];
  locale?: string;
  /** Where the paper is, for dates that have a time: "Europe/London". */
  timeZone?: string;
  labels?: Partial<typeof ourLabels>;
}

const heading = "mb-2 font-medium text-foreground text-sm/5";

/** The end of a magazine: first something to read next, then the letter, the subjects, and who answers for it. */
export function SiteFooterPublication({
  headingLevel = 2,
  name = text.name,
  motto = text.motto,
  home = "/",
  action = ourAction,
  pieces = ourPieces,
  reading,
  count = 5,
  topics = ourTopics,
  paper = ourPaper,
  correction = ourCorrection,
  letter = ourLetter,
  letterTitle = text.letterTitle,
  letterText = text.letterText,
  letterNote = text.letterNote,
  letterAction,
  privacyHref = ourPrivacyHref,
  rights = text.rights,
  legal = ourLegal,
  locale = ourLocale,
  timeZone,
  labels: ownLabels,
  className,
  ...props
}: SiteFooterPublicationProps) {
  const labels = { ...ourLabels, ...ownLabels };
  const Heading = `h${headingLevel}` as "h2";
  const full = pieces.map((piece) => ({ ...piece, summary: "", authors: [] }));
  const newest = sortArticles(full, "newest", { timeZone })
    .filter(({ id }) => id !== reading)
    .slice(0, count);
  const day = (date: string) =>
    formatArticleDate(date, { locale, timeZone, parts: { day: "numeric", month: "short" } });
  const link = ({ label, href }: FooterLink) => (
    <SiteFooterLink key={label} href={href}>
      {label}
    </SiteFooterLink>
  );
  const group = (title: string, links: readonly FooterLink[], columns?: string) => (
    <div className="min-w-0">
      <Heading className={heading}>{title}</Heading>
      <ul className={cn("m-0 flex list-none flex-col p-0", columns)}>
        {links.map((one) => (
          <li key={one.label} className="min-w-0 break-inside-avoid">
            {link(one)}
          </li>
        ))}
      </ul>
    </div>
  );

  return (
    <SiteFooter
      variant="line"
      {...props}
      className={cn("border-t-2 border-t-foreground [container:foot/inline-size]", className)}
    >
      {(name || action) && (
        <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-4 border-border border-b pb-6">
          {name && (
            <div className="min-w-0 max-w-full">
              <a
                href={home}
                className="block w-fit max-w-full rounded-sm text-4xl/tight tracking-[-0.03em] text-foreground wrap-anywhere [font-family:var(--glowyx-font-heading,var(--font-heading,inherit))] [font-weight:var(--glowyx-heading-weight,700)] focus-visible:outline-(length:--glowyx-ring-width,3px) focus-visible:outline-offset-2 focus-visible:outline-ring @[44rem]/foot:text-5xl/tight"
              >
                {name}
                <span className="sr-only">, {labels.home}</span>
              </a>
              {motto && <p className="mt-1 text-muted-foreground text-sm">{motto}</p>}
            </div>
          )}
          {action && (
            <a
              href={action.href}
              className={cn(
                buttonVariants(),
                "h-auto min-h-(--glowyx-control-md,--spacing(10)) max-w-full whitespace-normal py-1.5 text-center wrap-anywhere",
              )}
            >
              {action.label}
            </a>
          )}
        </div>
      )}

      {/* The order of the page is that of a phone. Beside each other the first part takes the height of the other two. */}
      <nav
        aria-label={labels.links}
        className={cn(
          "grid grid-cols-1 gap-x-16 gap-y-10 py-8 @[44rem]/foot:py-10",
          newest.length > 0 &&
            "@[52rem]/foot:grid-cols-2 @[64rem]/foot:grid-cols-[minmax(0,6fr)_minmax(0,5fr)] @[64rem]/foot:gap-x-20",
        )}
      >
        {newest.length > 0 && (
          <div className="min-w-0 @[52rem]/foot:row-span-2">
            <Heading className={heading}>{labels.newest}</Heading>
            <ul className="m-0 list-none p-0">
              {newest.map((piece, at) => (
                <li
                  key={piece.id}
                  className={cn(
                    "group/piece relative grid grid-cols-[3.75rem_minmax(0,1fr)] items-baseline gap-x-3 border-border border-t py-3",
                    // On a phone the rest is a screen of its own before the letter.
                    at > 2 && "@max-[30rem]/foot:hidden",
                  )}
                >
                  <a
                    href={piece.href}
                    className={cn(
                      textClasses({ size: "body", weight: "medium" }),
                      "col-start-2 text-pretty text-foreground underline-offset-4 after:absolute after:inset-0 after:rounded-sm focus-visible:outline-hidden focus-visible:after:outline-(length:--glowyx-ring-width,3px) focus-visible:after:outline-ring group-hover/piece:underline",
                    )}
                  >
                    {piece.title}
                  </a>
                  <time
                    dateTime={piece.published}
                    className="col-start-1 row-start-1 text-muted-foreground text-sm tabular-nums"
                    suppressHydrationWarning
                  >
                    {day(piece.published)}
                  </time>
                </li>
              ))}
            </ul>
          </div>
        )}

        {letter && (
          <div className="min-w-0 max-w-lg">
            <Heading className={cn(textClasses({ size: "title-md" }), "text-foreground")}>
              {letterTitle}
            </Heading>
            {letterText && (
              <p className="mt-1 mb-4 text-pretty text-muted-foreground text-sm/6">{letterText}</p>
            )}
            <SiteFooterPublicationLetter
              note={letterNote}
              privacyHref={privacyHref ?? undefined}
              action={letterAction}
              labels={ownLabels}
            />
          </div>
        )}

        <div className="grid min-w-0 grid-cols-1 gap-x-8 gap-y-8 @[20rem]/foot:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] @[30rem]/foot:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
          {topics.length > 0 &&
            group(
              labels.topics,
              topics.map(({ name: label, href }) => ({ label, href })),
              "@[30rem]/foot:block @[30rem]/foot:columns-2 @[30rem]/foot:gap-x-8",
            )}
          {group(labels.paper, [paper.masthead, paper.corrections, ...(paper.more ?? [])])}
        </div>
      </nav>

      {correction && (
        <p className="border-border border-t py-4 text-pretty text-muted-foreground text-sm/6">
          <strong className="font-medium text-foreground">
            {labels.putRight},{" "}
            <time dateTime={correction.date} suppressHydrationWarning>
              {day(correction.date)}
            </time>
          </strong>{" "}
          {correction.text}
          {correction.link && (
            <>
              {" "}
              <Link href={correction.link.href}>{correction.link.label}</Link>
            </>
          )}
        </p>
      )}

      {(rights || legal.length > 0) && (
        <SiteFooterBar className="border-border border-t pt-4">
          {rights && <p>{rights}</p>}
          {legal.map(link)}
        </SiteFooterBar>
      )}
    </SiteFooter>
  );
}
