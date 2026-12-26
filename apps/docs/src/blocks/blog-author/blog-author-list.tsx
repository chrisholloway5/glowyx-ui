"use client";

import { cn } from "cn";
import {
  ArticleDate,
  ArticleMedia,
  ArticleMeta,
  addressField,
  articleDay,
  ChoiceChip,
  ChoiceChips,
  formatArticleDate,
  groupArticles,
  Link,
  readingMinutes,
  sortArticles,
  type Topic,
  useAddressState,
} from "glowyx-ui";
import { Fragment } from "react";
import { type AuthorPiece, labels as ourLabels, pieces as ourPieces } from "./blog-author-data";

/** `?topic=workshop`: Back takes the subject away again, and from a piece it leads to the same list. */
const fields = { topic: addressField.text() };
const heading =
  "text-foreground [font-family:var(--glowyx-font-heading,var(--font-heading,inherit))]";
const title =
  "text-pretty underline-offset-4 after:absolute after:inset-0 after:rounded-md focus-visible:outline-hidden focus-visible:after:outline-(length:--glowyx-ring-width,3px) focus-visible:after:outline-ring group-hover/piece:underline";

export interface BlogAuthorListProps {
  /** The id of the person whose page it is. */
  person: string;
  /** Your own. The default ones aren't sent by the server, or the page would hold all of them twice. */
  pieces: readonly AuthorPiece[] | undefined;
  first: number;
  headingLevel: number;
  locale: string;
  timeZone: string | undefined;
  labels: Partial<typeof ourLabels> | undefined;
}

/** Everything somebody wrote: the newest with their pictures, and the others by year in a line each. */
export function BlogAuthorList({
  person,
  pieces = ourPieces,
  first,
  headingLevel,
  locale,
  timeZone,
  labels: ownLabels,
}: BlogAuthorListProps) {
  const labels = { ...ourLabels, ...ownLabels };
  const [address, setAddress] = useAddressState(fields);
  const full = pieces.map((piece) => ({ ...piece, summary: piece.summary ?? "" }));
  const sorted = sortArticles(full, "newest", { timeZone });

  const topics = new Map<string, { topic: Topic; count: number }>();
  for (const { topics: about } of sorted) {
    for (const topic of about) {
      const count = (topics.get(topic.id)?.count ?? 0) + 1;
      topics.set(topic.id, { topic, count });
    }
  }
  const byCount = [...topics.values()].sort((a, b) => b.count - a.count);
  const chosen = topics.has(address.topic) ? address.topic : undefined;
  const fits = ({ topics: about }: AuthorPiece) => !chosen || about.some(({ id }) => id === chosen);
  // A piece looks the same whichever subject is chosen.
  const newest = sorted.slice(0, first).filter(fits);
  const years = groupArticles(sorted.slice(first).filter(fits), "year", { locale, timeZone });

  const Heading = `h${Math.min(6, headingLevel + 1)}` as "h2";
  const Title = `h${Math.min(6, headingLevel + 2)}` as "h3";
  /** Who else wrote it, with the way to their page. The rest of the row belongs to the piece. */
  const others = ({ authors }: AuthorPiece) => {
    const rest = authors.filter(({ id }) => id !== person);
    if (rest.length === 0) return null;
    const names = new Intl.ListFormat(locale, { type: "conjunction" }).format(
      rest.map(({ name }) => name),
    );
    const [only] = rest;
    return rest.length === 1 && only?.href ? (
      <Link href={only.href} variant="quiet" className="pointer-events-auto text-inherit">
        {labels.together(names)}
      </Link>
    ) : (
      <span>{labels.together(names)}</span>
    );
  };

  if (sorted.length === 0) return <p className="text-muted-foreground">{labels.none}</p>;
  return (
    <div className="min-w-0">
      {byCount.length > 1 && (
        <ChoiceChips
          aria-label={labels.topics}
          overflow="scroll"
          locale={locale}
          value={chosen ?? ""}
          onValueChange={(value) => setAddress({ topic: value ?? "" }, { history: "push" })}
          className="mb-8 min-w-0 noscript:hidden"
        >
          <ChoiceChip value="" count={sorted.length}>
            {labels.all}
          </ChoiceChip>
          {byCount.map(({ topic: { id, name }, count }) => (
            <ChoiceChip key={id} value={id} count={count}>
              {name}
            </ChoiceChip>
          ))}
        </ChoiceChips>
      )}

      {newest.length > 0 && (
        <>
          <Heading className={cn(heading, "sr-only")}>{labels.newest}</Heading>
          <ul className="m-0 list-none border-foreground border-t-2 p-0">
            {newest.map((piece) => {
              const { id, href, summary, topics: about, published, updated, words, media } = piece;
              return (
                <li
                  key={id}
                  className="group/piece relative grid grid-cols-[minmax(0,1fr)_min(6rem,30%)] items-start gap-x-5 border-border py-6 not-first:border-t @2xl:grid-cols-[minmax(0,1fr)_13rem] @2xl:gap-x-10 @2xl:py-8"
                >
                  <div className="flex min-w-0 flex-col items-start *:max-w-full">
                    <Title
                      className={cn(
                        heading,
                        "text-xl/7 tracking-tight [font-weight:var(--glowyx-heading-weight,600)] @2xl:text-2xl/8",
                      )}
                    >
                      <a href={href} className={title}>
                        {piece.title}
                      </a>
                    </Title>
                    {about[0] && (
                      <p className="order-first mb-1 text-muted-foreground text-sm/5">
                        {about[0].name}
                      </p>
                    )}
                    {summary && (
                      <p className="mt-2 text-pretty text-muted-foreground @max-2xl:hidden">
                        {summary}
                      </p>
                    )}
                    <ArticleMeta className="pointer-events-none mt-2 @2xl:mt-3">
                      <ArticleDate value={published} locale={locale} timeZone={timeZone} />
                      {updated && (
                        <span>
                          {labels.updated}{" "}
                          <ArticleDate value={updated} locale={locale} timeZone={timeZone} />
                        </span>
                      )}
                      {words !== undefined && <span>{labels.minutes(readingMinutes(words))}</span>}
                      {others(piece)}
                    </ArticleMeta>
                  </div>
                  <ArticleMedia
                    article={piece}
                    ratio="1/1"
                    className="pointer-events-none @2xl:aspect-3/2"
                  >
                    {media}
                  </ArticleMedia>
                </li>
              );
            })}
          </ul>
        </>
      )}

      {years.length > 0 && (
        <>
          <Heading
            className={cn(
              heading,
              "border-foreground border-b-2 pb-2 text-xl/7 [font-weight:var(--glowyx-heading-weight,700)]",
              newest.length > 0 && "mt-10",
            )}
          >
            {labels.before}
          </Heading>
          {years.map(({ key, label, articles }) => (
            <div
              key={key}
              className="grid grid-cols-1 border-border py-3 not-last:border-b @2xl:grid-cols-[4rem_minmax(0,1fr)] @2xl:gap-x-6"
            >
              <Title
                className="py-1 text-muted-foreground text-sm/6 tabular-nums"
                suppressHydrationWarning
              >
                {label}
              </Title>
              <ul className="m-0 min-w-0 list-none p-0">
                {articles.map((piece) => {
                  const day = articleDay(piece.published, { timeZone });
                  const also = others(piece);
                  return (
                    <li
                      key={piece.id}
                      className="group/piece relative flex flex-col gap-x-4 py-1 *:max-w-full @2xl:flex-row @2xl:flex-wrap @2xl:items-baseline"
                    >
                      <a
                        href={piece.href}
                        className={cn(title, "min-w-0 text-foreground leading-6")}
                      >
                        {piece.title}
                      </a>
                      <ArticleMeta className="pointer-events-none @2xl:ms-auto">
                        {[
                          also && <Fragment key="also">{also}</Fragment>,
                          piece.topics[0] && <span key="topic">{piece.topics[0].name}</span>,
                          <time
                            key="day"
                            dateTime={day}
                            className="tabular-nums"
                            suppressHydrationWarning
                          >
                            {formatArticleDate(piece.published, {
                              locale,
                              timeZone,
                              parts: { day: "numeric", month: "short" },
                            })}
                          </time>,
                        ]}
                      </ArticleMeta>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </>
      )}
    </div>
  );
}
