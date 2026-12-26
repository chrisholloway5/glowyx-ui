import { cn } from "cn";
import {
  ArticleByline,
  ArticleMedia,
  ArticleSummary,
  ArticleTitle,
  Link,
  LinkArea,
  readingMinutes,
  relatedArticles,
  Section,
  type SectionProps,
  SectionTitle,
  textClasses,
} from "glowyx-ui";
import type { ReactNode } from "react";
import {
  type NextPiece,
  article as ourArticle,
  exclude as ourExclude,
  labels as ourLabels,
  locale as ourLocale,
  picks as ourPicks,
  pieces as ourPieces,
  type ReadPiece,
  text,
} from "./article-related-data";

export interface ArticleRelatedProps extends Omit<SectionProps, "title" | "children"> {
  /** One large and the others beside it, or one alone over the whole width, or titles without a picture. */
  look?: "lead" | "one" | "text";
  title?: ReactNode;
  /** The piece that people have just read. It is never offered. */
  article?: ReadPiece;
  pieces?: readonly NextPiece[];
  picks?: readonly string[];
  exclude?: readonly string[];
  /** The most that are shown. Default 3, and 4 as titles. Fewer stand there when fewer fit. */
  count?: number;
  locale?: string;
  /** Where the paper is, for dates that have a time: "Europe/London". */
  timeZone?: string;
  labels?: Partial<typeof ourLabels>;
}

/** Those chosen by hand, then those that fit. None that has nothing to do with the article comes in to fill up. */
function choose(
  article: ReadPiece,
  pieces: readonly NextPiece[],
  {
    picks,
    exclude,
    count,
    timeZone,
  }: Required<Pick<ArticleRelatedProps, "picks" | "exclude" | "count">> & {
    timeZone: string | undefined;
  },
): NextPiece[] {
  const free = pieces.filter(({ id }) => id !== article.id && !exclude.includes(id));
  const chosen = picks.flatMap((id) => free.find((piece) => piece.id === id) ?? []);
  const read = { ...article, href: "", title: "", summary: "", authors: [] };
  // Who is at part four has most likely been at part three.
  const isEarlier = ({ series }: NextPiece) =>
    !!series && series.id === article.series?.id && series.part < article.series.part;
  const fitting = relatedArticles(read, free, free.length, { timeZone });
  const all = [
    ...chosen,
    ...fitting.filter((piece) => !isEarlier(piece)),
    ...fitting.filter(isEarlier),
  ];
  return [...new Set(all)].slice(0, count);
}

/** What to read after an article, chosen for whoever has got to its end, and with the reason beside each. */
export function ArticleRelated({
  look = "lead",
  title = text.title,
  article = ourArticle,
  pieces = ourPieces,
  picks = ourPicks,
  exclude = ourExclude,
  count = look === "one" ? 1 : look === "text" ? 4 : 3,
  locale = ourLocale,
  timeZone,
  labels: ownLabels,
  ...props
}: ArticleRelatedProps) {
  const labels = { ...ourLabels, ...ownLabels };
  const shown = choose(article, pieces, { picks, exclude, count, timeZone });
  const [first, ...others] = shown;
  const topic = article.topics[0];
  if (!first && !topic) return null;
  const dates = { locale, timeZone };

  const reason = ({ series, topics }: NextPiece) => {
    if (series && series.id === article.series?.id) return labels.part(series.part, series.title);
    const shared = topics.find(({ id }) => article.topics.some((own) => own.id === id));
    return shared ? labels.also(shared.name) : labels.chosen;
  };
  const why = (piece: NextPiece, className?: string) => (
    // After the title for a screen reader, and above it for the eye.
    <p className={cn("order-first text-muted-foreground text-sm/5", className)}>{reason(piece)}</p>
  );
  const facts = (piece: NextPiece, className?: string) => (
    <ArticleByline
      {...dates}
      authors={piece.authors}
      published={piece.published}
      minutes={piece.words === undefined ? undefined : readingMinutes(piece.words)}
      labels={{ minutes: labels.minutes }}
      className={className}
    />
  );
  const picture = (piece: NextPiece, ratio: "16/9" | "3/2" | "1/1", className?: string) => (
    <ArticleMedia article={piece} ratio={ratio} className={className}>
      {piece.media}
    </ArticleMedia>
  );
  const isAlone = look === "one" || (look === "lead" && others.length === 0);

  return (
    <Section {...props}>
      <div
        className={cn(
          "border-foreground border-t-2 pt-4",
          look === "text" &&
            "@2xl:grid @2xl:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] @2xl:gap-x-10 @5xl:gap-x-20",
        )}
      >
        <div
          className={cn(
            "flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1",
            look === "text" ? "mb-4 @2xl:mb-0 @2xl:flex-col @2xl:justify-start" : "mb-6",
          )}
        >
          <SectionTitle className="min-w-0 text-xl/7 @2xl:text-2xl/8">{title}</SectionTitle>
          {topic && first && (
            <Link href={topic.href} className="min-w-0 text-sm/6">
              {labels.all(topic.name)}
            </Link>
          )}
        </div>

        {!first && topic && (
          <p className="text-pretty text-muted-foreground">
            {labels.none(topic.name)} <Link href={topic.href}>{labels.all(topic.name)}</Link>
          </p>
        )}

        {first && isAlone && (
          <LinkArea
            render={<article />}
            className="grid grid-cols-1 items-center gap-x-10 gap-y-6 @2xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] @5xl:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] @5xl:gap-x-16"
          >
            <div className="order-last flex min-w-0 flex-col items-start *:max-w-full @2xl:order-none">
              <ArticleTitle
                article={first}
                className="text-pretty text-3xl/[1.15] tracking-tight @5xl:text-5xl/[1.08]"
              />
              {why(first, "mb-2")}
              <ArticleSummary article={first} lines={6} className="mt-4 text-base/7" />
              {facts(first, "mt-5")}
            </div>
            {picture(first, "3/2")}
          </LinkArea>
        )}

        {first && !isAlone && look === "lead" && (
          <ul
            style={{ "--rows": others.length } as object}
            className="m-0 grid list-none grid-cols-1 gap-x-10 p-0 @2xl:grid-cols-2 @5xl:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] @5xl:grid-rows-[repeat(var(--rows),auto)_minmax(0,1fr)] @5xl:gap-x-14"
          >
            <li className="min-w-0 pb-6 @2xl:col-span-2 @5xl:col-span-1 @5xl:row-[1/-1] @5xl:pb-0">
              <LinkArea
                render={<article />}
                className="grid grid-cols-1 gap-x-10 gap-y-5 @2xl:grid-cols-2 @2xl:items-center @5xl:grid-cols-1"
              >
                <div className="order-last flex min-w-0 flex-col items-start *:max-w-full">
                  <ArticleTitle
                    article={first}
                    className="text-pretty text-2xl/[1.2] tracking-tight @2xl:text-3xl/[1.15] @5xl:text-4xl/[1.12]"
                  />
                  {why(first, "mb-1.5")}
                  <ArticleSummary article={first} lines={4} className="mt-3 text-base/7" />
                  {facts(first, "mt-4")}
                </div>
                {picture(first, "16/9")}
              </LinkArea>
            </li>
            {others.map((piece) => (
              <li
                key={piece.id}
                className="min-w-0 border-border border-t py-5 last:pb-0 @2xl:pb-0 @5xl:first-of-type:pt-0 @5xl:pb-5 @5xl:last:pb-0 @5xl:[&:nth-child(2)]:border-t-0 @5xl:[&:nth-child(2)]:pt-0"
              >
                <LinkArea
                  render={<article />}
                  className="grid h-full grid-cols-[minmax(0,1fr)_min(6rem,28%)] gap-x-5 @5xl:grid-cols-[minmax(0,1fr)_min(8.5rem,32%)]"
                >
                  <div className="flex min-w-0 flex-col items-start *:max-w-full">
                    <ArticleTitle
                      article={piece}
                      className="text-pretty text-lg/6 @5xl:text-xl/7"
                    />
                    {why(piece, "mb-1")}
                    <ArticleSummary article={piece} lines={3} className="mt-1.5 @max-5xl:hidden" />
                    {facts(piece, "mt-2")}
                  </div>
                  {picture(piece, "1/1")}
                </LinkArea>
              </li>
            ))}
          </ul>
        )}

        {first && look === "text" && (
          <ul className="m-0 list-none p-0">
            {shown.map((piece) => (
              <li
                key={piece.id}
                className="border-border py-4 not-first:border-t first:pt-0 last:pb-0"
              >
                <LinkArea
                  render={<article />}
                  className="flex min-w-0 flex-col items-start *:max-w-full"
                >
                  <ArticleTitle
                    article={piece}
                    className={cn(textClasses({ size: "title-md" }), "text-pretty @5xl:text-2xl/8")}
                  />
                  {why(piece, "mb-1")}
                  {facts(piece, "mt-1.5")}
                </LinkArea>
              </li>
            ))}
          </ul>
        )}
      </div>
    </Section>
  );
}
