import { cn } from "cn";
import {
  AnchorHeading,
  type Article,
  ArticleByline,
  ArticleTopics,
  Figure,
  FigureCaption,
  FigureCredit,
  Footnotes,
  formatDate,
  headingId,
  Link,
  NextLink,
  PreviousLink,
  PreviousNext,
  Prose,
  readingMinutes,
  Section,
  SectionDescription,
  SectionItemTitle,
  type SectionProps,
  SectionTitle,
  ShareActions,
  SidenoteArea,
  TableOfContents,
  type TableOfContentsItem,
} from "glowyx-ui";
import { Fragment, type ReactNode } from "react";
import {
  type ArticleCorrection,
  type ArticleNeighbour,
  type ArticlePart,
  article as ourArticle,
  caption as ourCaption,
  corrections as ourCorrections,
  credit as ourCredit,
  next as ourNext,
  opening as ourOpening,
  parts as ourParts,
  picture as ourPicture,
  portraits as ourPortraits,
  previous as ourPrevious,
  seriesHref as ourSeriesHref,
} from "./article-page-data";
import { ArticlePageNotes } from "./article-page-notes";
import { ArticlePageProgress } from "./article-page-progress";
import { labels as ourLabels, locale as ourLocale } from "./article-page-words";

export interface ArticlePageProps extends Omit<SectionProps, "title"> {
  article?: Article;
  seriesHref?: string | null;
  picture?: ReactNode;
  caption?: ReactNode;
  credit?: ReactNode;
  /** An `Avatar` for each author. */
  portraits?: ReactNode;
  /** What comes before the first heading. */
  opening?: ReactNode;
  /** The text by its headings. */
  parts?: readonly ArticlePart[];
  /** The text in one, from MDX or a CMS, in place of `opening` and `parts`. */
  children?: ReactNode;
  /**
   * The headings of `children`. Without them the contents are collected in the browser, and a phone then
   * gets their bar only with the script. An empty list is for a text that needs no contents.
   */
  contents?: readonly TableOfContentsItem[];
  corrections?: readonly ArticleCorrection[];
  previous?: ArticleNeighbour | null;
  next?: ArticleNeighbour | null;
  /** The line on top that fills as one reads. Leave it to your header, if that has one. */
  progress?: boolean;
  locale?: string;
  labels?: Partial<typeof ourLabels>;
}

/** The longer the title, the smaller. A letter of Chinese, Japanese or Korean is as wide as two. */
function sizeOf(title: string): string {
  const length = title.replace(/[\u3000-\u9fff\uac00-\ud7af\uff00-\uffef]/g, "xx").length;
  if (length > 90) return "text-2xl/tight @2xl:text-3xl/tight @5xl:text-4xl/tight";
  if (length > 40) return "text-3xl/tight @2xl:text-4xl/tight @5xl:text-5xl/tight";
  return "text-4xl/tight @2xl:text-5xl/tight @5xl:text-6xl/[1.08]";
}

/** A text that is only words is one paragraph. */
const asText = (words: ReactNode) => (typeof words === "string" ? <p>{words}</p> : words);

/** Pictures and tables that are wider than the lines reach into the margin, below any note that is there. */
const wide =
  "@[42rem]/sidenote:[&_[data-slot=figure][data-width=wide]]:clear-both @[42rem]/sidenote:[&_[data-slot=figure][data-width=wide]]:ms-0 @[42rem]/sidenote:[&_[data-slot=figure][data-width=wide]]:me-[calc(-1*(var(--glowyx-sidenote-width)+2rem))] @[42rem]/sidenote:[&_[data-slot=figure][data-width=wide]]:w-auto";

/** An article of your own has nothing of the sample's, least of all its corrections. */
const sampleOf = <T,>(article: Article, sample: T): T | null =>
  article === ourArticle ? sample : null;

/** A long read from its title to the next part: contents beside it, notes in its margin, mistakes at its foot. */
export function ArticlePage({
  article = ourArticle,
  seriesHref = sampleOf(article, ourSeriesHref),
  picture = sampleOf(article, ourPicture),
  caption = sampleOf(article, ourCaption),
  credit = sampleOf(article, ourCredit),
  portraits = sampleOf(article, ourPortraits),
  opening = sampleOf(article, ourOpening),
  parts = sampleOf(article, ourParts) ?? [],
  children,
  contents: ownContents,
  corrections = sampleOf(article, ourCorrections) ?? [],
  previous = sampleOf(article, ourPrevious),
  next = sampleOf(article, ourNext),
  progress = true,
  locale = ourLocale,
  labels: ownLabels,
  headingLevel = 1,
  ...props
}: ArticlePageProps) {
  const labels = { ...ourLabels, ...ownLabels };
  const { id, title, summary, topics, authors, published, updated, words, series } = article;
  const below = (steps: number) => Math.min(headingLevel + steps, 6) as 2;

  const taken = new Set([
    ...[id, `${id}-text`, `${id}-corrections`],
    ...parts.flatMap((part) => part.id ?? []),
  ]);
  const places = parts.map((part) => ({ ...part, id: part.id ?? headingId(part.title, taken) }));
  const contents = children
    ? ownContents
    : places.map((part) => ({ id: part.id, label: part.title, level: part.sub ? 3 : 2 }));
  // A short piece can be seen at a glance, and has no column for what it doesn't have.
  const hasContents = contents === undefined || contents.length > 2;
  const columns = hasContents
    ? "lg:grid lg:grid-cols-[13rem_minmax(0,1fr)] lg:gap-x-12 xl:gap-x-16"
    : "mx-auto max-w-220";
  const day = (date: string) => formatDate(date, { locale, dateStyle: "medium" });
  const seriesTitle =
    series &&
    (seriesHref ? (
      <Link href={seriesHref} className="wrap-anywhere">
        {series.title}
      </Link>
    ) : (
      series.title
    ));

  return (
    <Section headingLevel={headingLevel} spacing="sm" {...props}>
      {progress && <ArticlePageProgress of={id} />}
      <article
        id={id}
        className="print:[&_a[href^=http]]:after:content-['_('attr(href)')'] print:[&_:is(h1,h2,h3,h4)]:break-after-avoid"
      >
        <header className={cn("border-foreground border-t-2 pt-4 lg:pt-6", columns)}>
          <div
            className={cn(
              "flex min-w-0 flex-wrap items-baseline gap-x-4 gap-y-1 wrap-anywhere text-sm/6 not-last:not-empty:mb-5 *:min-w-0 *:max-w-full",
              hasContents && "lg:mb-0! lg:flex-col lg:items-start lg:gap-y-3 lg:pt-3",
            )}
          >
            <ArticleTopics topics={topics} label={labels.topics} />
            {series && (
              <p className="min-w-0 text-pretty text-muted-foreground">
                <span className={cn("tabular-nums", hasContents && "lg:block")}>
                  {labels.part(series.part, series.parts)}
                </span>
                <span className={cn(hasContents && "lg:hidden")}>, </span>
                {seriesTitle}
              </p>
            )}
          </div>
          <div className="min-w-0 max-w-3xl">
            <SectionTitle className={cn("tracking-tight", sizeOf(title))}>{title}</SectionTitle>
            {summary && (
              <SectionDescription className="mt-4 @2xl:mt-5">{summary}</SectionDescription>
            )}
            <ArticleByline
              size="md"
              authors={authors}
              portraits={portraits || undefined}
              published={published}
              updated={updated}
              locale={locale}
              labels={{ updated: labels.updated }}
              className="mt-6"
            >
              {words !== undefined && <span>{labels.minutes(readingMinutes(words))}</span>}
              {corrections.length > 0 && (
                <Link href={`#${id}-corrections`} tone="default">
                  {labels.corrected}
                </Link>
              )}
            </ArticleByline>
          </div>
        </header>

        <div className={cn("mt-8 @2xl:mt-10", columns, "print:block")}>
          {hasContents && (
            <TableOfContents
              {...(contents
                ? { items: contents }
                : { from: `[id=${JSON.stringify(`${id}-text`)}]` })}
              min={3}
              label={labels.contents}
              className="print:hidden"
            />
          )}
          <div className="min-w-0">
            {picture && (
              <Figure className="max-lg:mt-6 print:break-inside-avoid">
                <div className="aspect-3/2 overflow-hidden rounded-xl bg-muted *:size-full *:object-cover @2xl:aspect-2/1 @max-2xl:mx-[calc(-1*var(--glowyx-container-reach,0px))] @max-2xl:rounded-none">
                  {picture}
                </div>
                {(caption || credit) && (
                  <FigureCaption>
                    {caption}
                    {credit && <FigureCredit>{credit}</FigureCredit>}
                  </FigureCaption>
                )}
              </Figure>
            )}

            <SidenoteArea
              // Lines of up to 42rem, and beside them the margin for notes.
              containerClassName="mt-8 max-w-220 @2xl:mt-10"
              className="[--glowyx-sidenote-width:11rem]"
            >
              <Footnotes noteLabel={labels.note} listLabel={labels.allNotes}>
                {(children || opening || places.length > 0) && (
                  <Prose id={`${id}-text`} size="lg" measure="none" className={wide}>
                    {children ?? (
                      <>
                        {asText(opening)}
                        {places.map((part) => (
                          <Fragment key={part.id}>
                            <AnchorHeading
                              id={part.id}
                              level={below(part.sub ? 2 : 1)}
                              copyLabel={labels.copyHeading}
                              copiedLabel={labels.copied}
                              errorLabel={labels.notCopied}
                            >
                              {part.title}
                            </AnchorHeading>
                            {asText(part.content)}
                          </Fragment>
                        ))}
                      </>
                    )}
                  </Prose>
                )}
                <ArticlePageNotes
                  title={labels.notes}
                  headingLevel={below(1)}
                  backLabel={ownLabels?.backToText}
                  className="mt-12"
                />
              </Footnotes>

              {corrections.length > 0 && (
                <div
                  id={`${id}-corrections`}
                  className="mt-10 scroll-mt-[calc(max(0px,var(--glowyx-sticky-top,var(--glowyx-inset-top,0px))-var(--glowyx-kept-top,0px))+1rem)] rounded-lg bg-muted px-5 py-4 print:border print:border-border"
                >
                  <SectionItemTitle className="text-base/6">{labels.corrections}</SectionItemTitle>
                  <ul className="m-0 mt-1 grid list-none gap-3 p-0">
                    {corrections.map(({ date, text }, at) => (
                      // biome-ignore lint/suspicious/noArrayIndexKey: two may be of one day, and the list stays as it is
                      <li key={`${date} ${at}`} className="text-pretty text-sm/6">
                        <time
                          dateTime={date}
                          className="font-medium tabular-nums"
                          suppressHydrationWarning
                        >
                          {day(date)}
                        </time>
                        <span className="block text-muted-foreground">{text}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              <div className="mt-10 border-foreground border-t-2 pt-3 print:hidden">
                <ShareActions
                  title={title}
                  show="text"
                  className="-ms-4"
                  labels={{
                    group: labels.share,
                    share: labels.shareDevice,
                    copy: labels.copy,
                    copied: labels.copied,
                    notCopied: labels.notCopied,
                    email: labels.email,
                  }}
                />
                <PreviousNext label={labels.series} className="mt-6">
                  {previous && <PreviousLink {...previous} />}
                  {next && <NextLink {...next} />}
                </PreviousNext>
              </div>
            </SidenoteArea>
          </div>
        </div>
      </article>
    </Section>
  );
}
