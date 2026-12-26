import { cn } from "cn";
import {
  Callout,
  CalloutContent,
  Clause,
  Clauses,
  formatDate,
  Link,
  Section,
  SectionActions,
  SectionDescription,
  SectionHeader,
  SectionItemTitle,
  SectionPanel,
  type SectionProps,
  SectionTitle,
  TableOfContents,
} from "glowyx-ui";
import { type ReactNode, useId } from "react";
import {
  type LegalClause,
  type LegalFact,
  type LegalNotice,
  type LegalPart,
  type LegalPoint,
  type LegalVersion,
  facts as ourFacts,
  labels as ourLabels,
  locale as ourLocale,
  notices as ourNotices,
  parts as ourParts,
  summary as ourSummary,
  versions as ourVersions,
  text,
} from "./legal-page-data";
import { LegalPagePrint } from "./legal-page-print";

export interface LegalPageProps extends Omit<SectionProps, "title" | "children"> {
  title?: ReactNode;
  description?: ReactNode;
  /** What somebody has to know first, such as that this version is an old one. */
  notices?: readonly LegalNotice[];
  /** From when it holds, for whom, and which version it is. */
  facts?: readonly LegalFact[];
  /** Up to seven sentences, each with the part that has all of it. An empty list leaves the summary out. */
  summary?: readonly LegalPoint[];
  /** The text itself. */
  parts?: readonly LegalPart[];
  /** What was different, version by version, the newest first. */
  versions?: readonly LegalVersion[];
  labels?: Partial<typeof ourLabels>;
  locale?: string;
}

/** A clause that is only words stands in the data as those words. */
const isWhole = (clause: ReactNode | LegalClause): clause is LegalClause =>
  typeof clause === "object" && clause !== null && "text" in clause;

/** Terms, a privacy notice or a contract: to read, to quote, to look something up in, and to print. */
export function LegalPage({
  headingLevel = 1,
  title = text.title,
  description = text.description,
  notices = ourNotices,
  facts = ourFacts,
  summary = ourSummary,
  parts = ourParts,
  versions = ourVersions,
  labels: ownLabels,
  locale = ourLocale,
  ...props
}: LegalPageProps) {
  const id = useId();
  const labels = { ...ourLabels, ...ownLabels };
  const day = (date: string) => (
    <time dateTime={date} suppressHydrationWarning>
      {formatDate(date, { locale, dateStyle: "long" })}
    </time>
  );
  const numberOf = (part: string) => parts.findIndex((one) => one.id === part) + 1;
  const told = new Set(summary.map(({ part }) => part));
  const leftOut = parts.filter((part) => !part.removed && !told.has(part.id));
  const contents = parts
    .filter(({ removed }) => !removed)
    .map((part) => ({ id: part.id, label: `${numberOf(part.id)}. ${part.title}` }));
  const hasNotes = parts.some(({ note, changed }) => note || changed);

  return (
    <Section headingLevel={headingLevel} {...props}>
      <div
        id={`${id}-paper`}
        className="print:[&_:is(h1,h2,h3,h4)]:break-after-avoid print:[&_a[href^=http]]:after:content-['_('attr(href)')']"
      >
        <SectionHeader className="mb-8 @2xl:mb-10">
          <SectionTitle size="lg">{title}</SectionTitle>
          {description && <SectionDescription>{description}</SectionDescription>}
        </SectionHeader>

        <div className="flex flex-wrap items-center justify-between gap-x-12 gap-y-5 border-border border-y py-5">
          {facts.length > 0 && (
            <dl className="flex min-w-0 flex-wrap gap-x-12 gap-y-4">
              {facts.map(({ label, value, date }) => (
                <div key={label} className="min-w-0">
                  <dt className="text-muted-foreground text-sm">{label}</dt>
                  <dd className="mt-0.5 font-medium">{date ? day(date) : value}</dd>
                </div>
              ))}
            </dl>
          )}
          <SectionActions className="w-auto not-first:mt-0">
            <LegalPagePrint
              area={`${id}-paper`}
              title={typeof title === "string" ? title : undefined}
            >
              {labels.print}
            </LegalPagePrint>
          </SectionActions>
        </div>

        {[...notices.entries()].map(([at, { tone = "info", text: words, link }]) => (
          <Callout key={at} tone={tone} toneLabel={labels.notice} className="mt-6">
            <CalloutContent>
              {words}
              {link && (
                <>
                  {" "}
                  <Link href={link.href} tone="default">
                    {link.label}
                  </Link>
                </>
              )}
            </CalloutContent>
          </Callout>
        ))}

        <div className="mt-10 grid grid-cols-1 gap-y-8 lg:mt-14 lg:grid-cols-[13rem_minmax(0,1fr)] lg:gap-x-12 xl:gap-x-16 print:block">
          <TableOfContents items={contents} label={labels.contents} className="print:hidden" />
          <div className="min-w-0">
            {summary.length > 0 && (
              <SectionPanel size="sm" className="mb-14 print:border print:border-border">
                <SectionItemTitle size="md">{labels.summary}</SectionItemTitle>
                <ul className="mt-3">
                  {[...summary.entries()].map(([at, { text: words, part }]) => (
                    <li
                      key={at}
                      className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 border-border border-b py-3"
                    >
                      <span className="min-w-0 grow basis-72">{words}</span>
                      {numberOf(part) > 0 && (
                        <Link href={`#${part}`} variant="quiet" className="text-sm">
                          {labels.part(numberOf(part))}
                        </Link>
                      )}
                    </li>
                  ))}
                </ul>
                <p className="mt-4 text-pretty text-muted-foreground text-sm">
                  {leftOut.length > 0 ? labels.full : labels.whole}
                  {leftOut.map((part, at) => (
                    <span key={part.id}>
                      {at > 0 ? ", " : " "}
                      <Link href={`#${part.id}`} tone="default">
                        {part.title}
                      </Link>
                    </span>
                  ))}
                </p>
              </SectionPanel>
            )}

            <Clauses
              headingLevel={Math.min(headingLevel + 1, 6) as 2}
              removedLabel={labels.removed}
              className={cn("max-w-3xl", hasNotes && "@5xl:max-w-none")}
            >
              {parts.map(({ id: place, title: name, clauses, note, changed, removed }) => (
                <Clause
                  key={place}
                  id={place}
                  title={name}
                  removed={removed}
                  // What stands beside the clauses is the only text that a part has of its own.
                  className={cn(
                    hasNotes &&
                      !removed &&
                      "@5xl:grid-cols-[var(--glowyx-numbered-clauses-column,3.25rem)_minmax(0,1fr)_14rem] @5xl:*:data-[slot=clause-text]:col-start-3 @5xl:*:data-[slot=clause-text]:row-span-2 @5xl:*:data-[slot=clause-text]:row-start-1",
                  )}
                >
                  {(note || changed) && (
                    // Paper has no backgrounds, so a rule marks it there, and no page ends between it and its clauses.
                    <aside className="print:break-inside-avoid print:break-after-avoid print:rounded-none print:border-border print:border-s print:py-0 rounded-lg bg-muted px-4 py-3 text-sm leading-6 @5xl:ms-8 @5xl:rounded-none @5xl:border-border @5xl:border-s @5xl:bg-transparent @5xl:py-0.5 @5xl:ps-5 @5xl:pe-0">
                      {note && (
                        <>
                          <p className="font-medium">{labels.note}</p>
                          <p className="text-pretty text-muted-foreground">{note}</p>
                        </>
                      )}
                      {changed && (
                        <p
                          className={cn("text-muted-foreground", note && "mt-2")}
                          suppressHydrationWarning
                        >
                          {labels.changed(formatDate(changed, { locale, dateStyle: "medium" }))}
                        </p>
                      )}
                    </aside>
                  )}
                  {[...clauses.entries()].map(([at, clause]) =>
                    isWhole(clause) ? (
                      <Clause key={at} id={clause.id}>
                        {clause.text}
                        {[...(clause.points ?? []).entries()].map(([point, words]) => (
                          <Clause key={point}>{words}</Clause>
                        ))}
                      </Clause>
                    ) : (
                      <Clause key={at}>{clause}</Clause>
                    ),
                  )}
                </Clause>
              ))}
            </Clauses>

            {versions.length > 0 && (
              <div className="mt-16 border-border border-t pt-10">
                <SectionItemTitle size="md">{labels.versions}</SectionItemTitle>
                <ol className="mt-6 flex flex-col gap-y-6">
                  {versions.map(({ date, title: name, text: words, link }) => (
                    <li
                      key={date}
                      className="grid grid-cols-1 gap-x-8 gap-y-1 @2xl:grid-cols-[10rem_minmax(0,1fr)]"
                    >
                      <p className="text-muted-foreground">{day(date)}</p>
                      <div className="min-w-0 max-w-prose">
                        <p className="font-medium">{name}</p>
                        <p className="mt-1 text-pretty text-muted-foreground">{words}</p>
                        {link && (
                          <Link
                            href={link.href}
                            className="wrap-anywhere mt-2 inline-block text-sm"
                          >
                            {link.label}
                          </Link>
                        )}
                      </div>
                    </li>
                  ))}
                </ol>
              </div>
            )}
          </div>
        </div>
      </div>
    </Section>
  );
}
