import { cn } from "cn";
import {
  ArticleDate,
  ArticleMedia,
  ArticleMeta,
  Breadcrumbs,
  BreadcrumbsItem,
  BreadcrumbsLink,
  BreadcrumbsList,
  BreadcrumbsPage,
  BreadcrumbsSeparator,
  buttonVariants,
  formatArticleDate,
  Link,
  readingMinutes,
  Section,
  SectionItemTitle,
  type SectionProps,
  SectionTitle,
  ShowMore,
  sortArticles,
  Tag,
  type Topic,
} from "glowyx-ui";
import { RssIcon } from "lucide-react";
import { createElement, Fragment, type ReactNode } from "react";
import {
  type Follow,
  follow as ourFollow,
  home as ourHome,
  labels as ourLabels,
  locale as ourLocale,
  near as ourNear,
  pageHref as ourPageHref,
  parts as ourParts,
  picks as ourPicks,
  pieces as ourPieces,
  trail as ourTrail,
  type PlainLink,
  type TopicPart,
  type TopicPiece,
  text,
} from "./blog-topic-data";
import { BlogTopicPages } from "./blog-topic-pages";

/**
 * Up to so many letters are simply shown. More get a button that folds them, whose place has to be
 * kept free until the page has measured them: below a short text everything would move up then.
 */
const SHORT = 320;

export interface BlogTopicProps extends Omit<SectionProps, "title" | "children"> {
  /** The name of the subject. */
  title?: string;
  description?: string | null;
  trail?: readonly PlainLink[];
  follow?: Follow | null;
  /** Everything on the subject. */
  pieces?: readonly TopicPiece[];
  picks?: readonly { id: string; why: string }[];
  parts?: readonly TopicPart[];
  near?: readonly Topic[];
  /**
   * Which page of the list by date it is. Only the first has the introduction, the picks and the parts.
   * One beyond the last shows the last.
   */
  page?: number;
  /** How many of the list by date stand on a page. */
  pageSize?: number;
  home?: string;
  pageHref?: string;
  locale?: string;
  /** Where the paper is, for dates that have a time: "Europe/London". */
  timeZone?: string;
  labels?: Partial<typeof ourLabels>;
}

/** So few need no order of their own: they are one list. */
const FEW = 6;

const cover =
  "text-pretty text-foreground underline-offset-4 after:absolute after:inset-0 after:rounded-md focus-visible:outline-hidden focus-visible:after:outline-(length:--glowyx-ring-width,3px) focus-visible:after:outline-ring group-hover/piece:underline";

/** Everything on one subject, in the order to read it in: where to begin, its parts, and then the rest by date. */
export function BlogTopic({
  title = text.title,
  description = text.description,
  trail = ourTrail,
  follow = ourFollow,
  pieces = ourPieces,
  picks = ourPicks,
  parts = ourParts,
  near = ourNear,
  page: askedPage = 1,
  pageSize = 20,
  home = ourHome,
  pageHref = ourPageHref,
  headingLevel = 1,
  locale = ourLocale,
  timeZone,
  labels: ownLabels,
  ...props
}: BlogTopicProps) {
  const labels = { ...ourLabels, ...ownLabels };
  const dates = { locale, timeZone };
  const sorted = sortArticles(
    pieces.map((piece) => ({ ...piece, summary: "", topics: [], authors: [] })),
    "newest",
    { timeZone },
  );

  // Each piece stands in one place: first the picks, then the parts, and what is left goes by date.
  const free = new Map(sorted.map((piece) => [piece.id, piece]));
  const take = (id: string) => {
    const piece = free.get(id);
    free.delete(id);
    return piece ? [piece] : [];
  };
  const isSmall = sorted.length < FEW;
  const begin = isSmall
    ? []
    : picks.flatMap(({ id, why }) => take(id).map((piece) => ({ piece, why })));
  const chapters = isSmall
    ? []
    : parts
        .map((part) => ({ ...part, pieces: part.pieces.flatMap(take) }))
        .filter((part) => part.pieces.length > 0);
  const rest = [...free.values()];
  const pages = Math.max(1, Math.ceil(rest.length / pageSize));
  // It mostly comes out of an address, where anything may stand.
  const page = Math.min(pages, Math.max(1, Math.trunc(askedPage) || 1));
  const isFirst = page === 1;
  const shown = rest.slice((page - 1) * pageSize).slice(0, pageSize);
  const oldest = sorted.at(-1);
  /** Whether something stands above the list by date. */
  const hasOrder = isFirst && begin.length + chapters.length > 0;

  const facts = ({ updated, words }: TopicPiece, before?: ReactNode) => (
    <ArticleMeta className="pointer-events-none">
      {before}
      {updated && (
        <span>
          {labels.updated} <ArticleDate value={updated} {...dates} />
        </span>
      )}
      {words !== undefined && <span>{labels.minutes(readingMinutes(words))}</span>}
    </ArticleMeta>
  );
  const paragraphs = description?.split(/\n\s*\n/).map((paragraph) => (
    <p key={paragraph} className="text-pretty text-lg/7 not-first:mt-3">
      {paragraph}
    </p>
  ));
  const row =
    "group/piece relative flex min-w-0 flex-col gap-x-6 *:max-w-full @2xl:flex-row @2xl:items-baseline @2xl:justify-between";
  const heading = "text-2xl/8 tracking-tight @2xl:text-3xl/9";

  return (
    <Section headingLevel={headingLevel} {...props}>
      {trail.length > 0 && (
        <Breadcrumbs label={labels.trail} className="mb-6">
          <BreadcrumbsList>
            {trail.map(({ label, href }) => (
              <Fragment key={href}>
                <BreadcrumbsItem>
                  <BreadcrumbsLink href={href}>{label}</BreadcrumbsLink>
                </BreadcrumbsItem>
                <BreadcrumbsSeparator />
              </Fragment>
            ))}
            <BreadcrumbsItem>
              <BreadcrumbsPage>{title}</BreadcrumbsPage>
            </BreadcrumbsItem>
          </BreadcrumbsList>
        </Breadcrumbs>
      )}

      <div className="grid grid-cols-1 gap-x-16 gap-y-8 border-foreground border-b-2 pb-8 @5xl:grid-cols-[minmax(0,1fr)_18rem] @5xl:pb-12">
        <div className="min-w-0">
          <SectionTitle
            size="lg"
            className="text-5xl/[1.05] tracking-[-0.03em] @2xl:text-6xl/[1.05] @5xl:text-8xl/[1]"
          >
            {title}
          </SectionTitle>
          <p className="mt-3 text-muted-foreground" suppressHydrationWarning>
            {isFirst
              ? oldest &&
                labels.count(
                  sorted.length,
                  formatArticleDate(oldest.published, { ...dates, parts: { year: "numeric" } }),
                )
              : labels.page(page, pages)}
          </p>
          {isFirst &&
            description &&
            (description.length > SHORT ? (
              <ShowMore
                lines={7}
                tolerance={2}
                moreLabel={labels.more}
                lessLabel={labels.less}
                className="mt-6 max-w-prose"
              >
                {paragraphs}
              </ShowMore>
            ) : (
              <div className="mt-6 max-w-prose">{paragraphs}</div>
            ))}
          {!isFirst && (
            <p className="mt-4">
              <Link href={home}>{labels.start}</Link>
            </p>
          )}
        </div>
        {isFirst && follow && (
          <div className="flex min-w-0 flex-wrap items-center gap-x-4 gap-y-3 @5xl:self-end">
            <p className="w-full max-w-prose text-pretty text-muted-foreground text-sm/6">
              {follow.text}
            </p>
            {follow.mail && (
              <a
                href={follow.mail.href}
                className={cn(
                  buttonVariants(),
                  "h-auto min-h-(--glowyx-control-md,--spacing(10)) max-w-full whitespace-normal py-1.5 text-center wrap-anywhere",
                )}
              >
                {follow.mail.label}
              </a>
            )}
            {follow.feed && (
              <Link href={follow.feed.href} className="min-w-0 text-sm/6">
                <RssIcon aria-hidden="true" className="me-1.5 inline size-3.5 align-[-0.125em]" />
                {follow.feed.label}
              </Link>
            )}
          </div>
        )}
      </div>

      {isFirst && begin.length > 0 && (
        <div className="pt-8 pb-2 @5xl:pt-12 @5xl:pb-6">
          <SectionItemTitle className={heading}>{labels.begin}</SectionItemTitle>
          <ol className="m-0 mt-2 list-none p-0">
            {begin.map(({ piece, why }, at) => (
              <li
                key={piece.id}
                className="group/piece relative grid grid-cols-[2rem_minmax(0,1fr)] gap-x-4 border-border py-6 not-last:border-b @lg:grid-cols-[2rem_minmax(0,1fr)_min(9rem,28%)] @2xl:gap-x-8 @5xl:grid-cols-[5rem_minmax(0,1fr)_15rem] @5xl:items-center @5xl:gap-x-12"
              >
                <span
                  aria-hidden="true"
                  className="text-4xl/[1] text-primary tabular-nums tracking-tight [font-family:var(--glowyx-font-heading,var(--font-heading,inherit))] [font-weight:var(--glowyx-heading-weight,700)] @5xl:text-7xl/[1]"
                  suppressHydrationWarning
                >
                  {new Intl.NumberFormat(locale).format(at + 1)}
                </span>
                <div className="flex min-w-0 flex-col items-start gap-y-2 *:max-w-full">
                  <SectionItemTitle
                    render={createElement(`h${Math.min(6, headingLevel + 2)}`)}
                    className="text-xl/7 tracking-tight @5xl:text-2xl/8"
                  >
                    <a href={piece.href} className={cover}>
                      {piece.title}
                    </a>
                  </SectionItemTitle>
                  <p className="max-w-prose text-pretty text-muted-foreground">{why}</p>
                  {facts(piece)}
                </div>
                {piece.media && (
                  <ArticleMedia article={piece} className="pointer-events-none @max-lg:hidden">
                    {piece.media}
                  </ArticleMedia>
                )}
              </li>
            ))}
          </ol>
        </div>
      )}

      {isFirst &&
        chapters.map(({ title: name, text: about, pieces: own, numbered }, at) => {
          const List = numbered ? "ol" : "ul";
          return (
            <div
              key={name}
              className={cn(
                "grid grid-cols-1 gap-x-16 gap-y-4 border-foreground pt-6 pb-8 @5xl:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] @5xl:pt-8 @5xl:pb-12",
                // The head of the page ends with a line of its own.
                at + begin.length > 0 && "border-t",
              )}
            >
              <div className="min-w-0">
                <SectionItemTitle className={heading}>{name}</SectionItemTitle>
                {about && (
                  <p className="mt-2 max-w-prose text-pretty text-muted-foreground">{about}</p>
                )}
              </div>
              <List className="m-0 min-w-0 list-none p-0">
                {own.map((piece, place) => (
                  <li
                    key={piece.id}
                    className="flex gap-x-4 border-border py-2.5 not-last:border-b"
                  >
                    {numbered && (
                      <span
                        aria-hidden="true"
                        className="w-5 shrink-0 text-muted-foreground tabular-nums leading-6"
                        suppressHydrationWarning
                      >
                        {new Intl.NumberFormat(locale).format(place + 1)}
                      </span>
                    )}
                    <div className={cn(row, "grow")}>
                      <a href={piece.href} className={cn(cover, "min-w-0 font-medium leading-6")}>
                        {piece.title}
                      </a>
                      <div className="@2xl:shrink-0">{facts(piece)}</div>
                    </div>
                  </li>
                ))}
              </List>
            </div>
          );
        })}

      {shown.length > 0 && (
        <div className={cn("border-foreground pt-6 @5xl:pt-8", hasOrder && "border-t")}>
          <SectionItemTitle className={cn(heading, "mb-3")}>
            {hasOrder ? labels.rest : labels.only}
          </SectionItemTitle>
          <ul className="m-0 list-none p-0">
            {shown.map((piece) => (
              <li key={piece.id} className="border-border py-2.5 not-last:border-b">
                <div className={row}>
                  <a href={piece.href} className={cn(cover, "min-w-0 leading-6")}>
                    {piece.title}
                  </a>
                  <div className="@2xl:shrink-0">
                    {facts(piece, <ArticleDate value={piece.published} {...dates} />)}
                  </div>
                </div>
              </li>
            ))}
          </ul>
          {pages > 1 && (
            <BlogTopicPages
              page={page}
              pages={pages}
              home={home}
              pageHref={pageHref}
              locale={locale}
              labels={ownLabels}
            />
          )}
        </div>
      )}
      {sorted.length === 0 && <p className="pt-8 text-muted-foreground">{labels.none}</p>}

      {near.length > 0 && (
        <div className="mt-10 flex flex-wrap items-center gap-x-4 gap-y-2">
          <SectionItemTitle className="text-base/6">{labels.near}</SectionItemTitle>
          <ul className="m-0 flex min-w-0 list-none flex-wrap gap-2 p-0">
            {near.map(({ id, name, href }) => (
              <li key={id} className="flex min-w-0 max-w-full">
                <Tag href={href}>{name}</Tag>
              </li>
            ))}
          </ul>
        </div>
      )}
    </Section>
  );
}
