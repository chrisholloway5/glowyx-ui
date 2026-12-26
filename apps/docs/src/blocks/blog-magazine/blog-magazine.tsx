import { cn } from "cn";
import {
  ArticleByline,
  ArticleDate,
  ArticleMedia,
  ArticleSummary,
  ArticleTitle,
  Avatar,
  articleDay,
  formatArticleDate,
  formatTimeOfDay,
  Link,
  LinkArea,
  readingMinutes,
  Section,
  SectionItemTitle,
  type SectionProps,
  SectionTitle,
  type Topic,
} from "glowyx-ui";
import { ChevronRightIcon } from "lucide-react";
import type { ReactNode } from "react";
import {
  type Brief,
  type MagazinePiece,
  beside as ourBeside,
  briefs as ourBriefs,
  briefsHref as ourBriefsHref,
  fresh as ourFresh,
  lead as ourLead,
  now as ourNow,
  opinions as ourOpinions,
  pieces as ourPieces,
  portraits as ourPortraits,
  topics as ourTopics,
  text,
} from "./blog-magazine-data";
import { BlogMagazineFresh } from "./blog-magazine-fresh";
import { labels as ourLabels, locale as ourLocale } from "./blog-magazine-words";
import { clockOf, newestFirst, zonesOf } from "./blog-magazine-zones";

export interface BlogMagazineProps extends Omit<SectionProps, "title" | "children"> {
  title?: ReactNode;
  /** When the page was put together. What is of this day has its time. */
  now?: string;
  pieces?: readonly MagazinePiece[];
  lead?: string | null;
  beside?: readonly string[];
  opinions?: readonly string[];
  topics?: readonly Topic[];
  briefs?: readonly Brief[];
  briefsHref?: string | null;
  portraits?: Readonly<Record<string, ReactNode>>;
  /** How many have come out since. */
  fresh?: number;
  locale?: string;
  /** Where the paper is, for dates that have a zone: "Europe/London". */
  timeZone?: string;
  labels?: Partial<typeof ourLabels>;
}

const cover =
  "text-pretty text-foreground underline-offset-4 after:absolute after:inset-0 after:rounded-md focus-visible:outline-hidden focus-visible:after:outline-(length:--glowyx-ring-width,3px) focus-visible:after:outline-ring group-hover/piece:underline";
const zone = "text-base/6 @2xl:text-lg/6";

/** The front page of a paper: one story on top, news of one line, two opinions, and a band for each subject. */
export function BlogMagazine({
  title = text.title,
  now = ourNow,
  pieces = ourPieces,
  lead: leadId = ourLead,
  beside: besideIds = ourBeside,
  opinions: opinionIds = ourOpinions,
  topics = ourTopics,
  briefs: allBriefs = ourBriefs,
  briefsHref = ourBriefsHref,
  portraits = ourPortraits,
  fresh = ourFresh,
  headingLevel = 2,
  locale = ourLocale,
  timeZone,
  labels: ownLabels,
  ...props
}: BlogMagazineProps) {
  const labels = { ...ourLabels, ...ownLabels };
  const dates = { locale, timeZone };
  const { lead, beside, opinions, briefs, bands } = zonesOf(pieces, {
    lead: leadId,
    beside: besideIds,
    opinions: opinionIds,
    topics,
    briefs: allBriefs,
    hasMoreBriefs: briefsHref !== null,
    timeZone,
  });

  /** The level of a title below the heading of its zone. */
  const below = Math.min(6, headingLevel + 2) as 3 | 4 | 5 | 6;
  const today = articleDay(now, { timeZone });
  const date = formatArticleDate(now, { ...dates, dateStyle: "full" });
  // Of a day alone nobody knows the time, and midnight would be wrong.
  const clock = clockOf(now, timeZone);
  const time = clock && formatTimeOfDay(clock, { locale });
  /** The time of what is of today, and the day of what is older. */
  const when = (moment: string) => {
    const day = articleDay(moment, { timeZone });
    const clock = clockOf(moment, timeZone);
    const isThisYear = day.slice(0, 4) === today.slice(0, 4);
    return (
      <time
        dir="auto"
        dateTime={clock && day === today ? `${day}T${clock}` : day}
        suppressHydrationWarning
      >
        {clock && day === today
          ? formatTimeOfDay(clock, { locale })
          : formatArticleDate(moment, {
              ...dates,
              ...(isThisYear && { parts: { day: "numeric", month: "short" } }),
            })}
      </time>
    );
  };
  const facts = (piece: MagazinePiece, className?: string, more?: ReactNode) => (
    <ArticleByline
      {...dates}
      authors={piece.authors.map(({ id, name }) => ({ id, name }))}
      published={piece.published}
      className={className}
    >
      {piece.words !== undefined && (
        <span dir="auto">{labels.minutes(readingMinutes(piece.words))}</span>
      )}
      {more}
    </ArticleByline>
  );
  /** A title in a list, with its day below it. All of the row is its link. */
  const row = (piece: MagazinePiece) => (
    <div className="group/piece relative min-w-0">
      <a href={piece.href} className={cn(cover, "font-medium leading-6")}>
        {piece.title}
      </a>
      <p className="mt-0.5 text-muted-foreground text-sm/5">
        <ArticleDate value={piece.published} {...dates} />
      </p>
    </div>
  );

  const updates = newestFirst(lead?.updates ?? [], ({ time }) => time, timeZone).slice(0, 3);
  const changed = updates[0]?.time ?? lead?.updated;
  const isAlone = briefs.length + opinions.length === 0;
  const hasPicture = lead?.media !== null;

  return (
    <Section headingLevel={headingLevel} {...props}>
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-1 border-foreground border-t-2 border-b border-b-border py-3">
        <SectionTitle className="min-w-0 text-xl/7 @2xl:text-2xl/8">{title}</SectionTitle>
        <BlogMagazineFresh
          since={now}
          time={time || date}
          count={fresh}
          // Only its own: what a server writes itself, such as `asOf`, can't go to the browser.
          labels={{
            ...(ownLabels?.fresh && { fresh: ownLabels.fresh }),
            ...(ownLabels?.show && { show: ownLabels.show }),
          }}
        >
          {time ? labels.asOf(time, date) : date}
        </BlogMagazineFresh>
      </div>

      {!lead && briefs.length === 0 && <p className="pt-6 text-muted-foreground">{labels.none}</p>}

      <div
        className={cn(
          "grid grid-cols-1 gap-y-8 pt-6 @2xl:gap-x-10 @5xl:gap-x-0 @5xl:pt-8",
          !isAlone && "@2xl:grid-cols-2",
          briefs.length > 0 &&
            opinions.length > 0 &&
            "@5xl:grid-cols-[minmax(0,3fr)_minmax(0,6fr)_minmax(0,3fr)]",
          briefs.length > 0 &&
            opinions.length === 0 &&
            "@5xl:grid-cols-[minmax(0,3fr)_minmax(0,8fr)]",
          briefs.length === 0 &&
            opinions.length > 0 &&
            "@5xl:grid-cols-[minmax(0,8fr)_minmax(0,3fr)]",
        )}
      >
        {lead && (
          <div
            className={cn(
              "min-w-0 border-border @2xl:col-span-full @5xl:col-span-1",
              briefs.length > 0 && "@5xl:border-s @5xl:ps-8",
              opinions.length > 0 && "@5xl:border-e @5xl:pe-8",
            )}
          >
            <LinkArea
              render={<article />}
              className={cn(
                "grid grid-cols-1 gap-x-14 gap-y-5",
                isAlone &&
                  hasPicture &&
                  "@5xl:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] @5xl:items-center",
              )}
            >
              <div
                className={cn(
                  "flex min-w-0 flex-col items-start *:max-w-full",
                  hasPicture && "order-last",
                  hasPicture && isAlone && "@5xl:order-none",
                )}
              >
                <ArticleTitle
                  article={lead}
                  className={cn(
                    "text-balance text-3xl/[1.15] tracking-tight @2xl:text-5xl/[1.08]",
                    hasPicture
                      ? !isAlone && "@5xl:text-4xl/[1.12]"
                      : "text-4xl/[1.1] @2xl:text-6xl/[1.05]",
                  )}
                />
                <ArticleSummary article={lead} lines={6} className="mt-3 text-base/7" />
                {facts(
                  lead,
                  "mt-3",
                  changed && (
                    <span className="font-medium text-foreground">
                      {labels.updated} {when(changed)}
                    </span>
                  ),
                )}
              </div>
              {hasPicture && (
                <ArticleMedia
                  article={lead}
                  ratio={isAlone ? "3/2" : "16/9"}
                  priority
                  className="print:hidden"
                >
                  {lead.media}
                </ArticleMedia>
              )}
            </LinkArea>
            {updates.length > 0 && (
              <ul
                aria-label={labels.updates}
                className="m-0 mt-5 grid list-none grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-2 border-primary border-s-2 p-0 ps-4"
              >
                {updates.map((update) => (
                  <li
                    key={`${update.time} ${update.text}`}
                    className="col-span-2 grid grid-cols-subgrid"
                  >
                    <span className="text-muted-foreground text-sm/6 tabular-nums">
                      {when(update.time)}
                    </span>
                    <p className="min-w-0 text-pretty">{update.text}</p>
                  </li>
                ))}
              </ul>
            )}
            {beside.length > 0 && (
              <div className="mt-6 border-border border-t pt-4">
                <p className="text-muted-foreground text-sm/5">{labels.beside}</p>
                <ul className="m-0 mt-2 grid list-none grid-cols-1 gap-x-8 gap-y-3 p-0 @2xl:grid-cols-2">
                  {beside.map((piece) => (
                    <li key={piece.id} className="min-w-0">
                      {row(piece)}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}

        {briefs.length > 0 && (
          <div className="min-w-0 border-border border-t pt-5 @5xl:-order-1 @5xl:border-t-0 @5xl:pe-8 @5xl:pt-0">
            <SectionItemTitle className={zone}>{labels.briefs}</SectionItemTitle>
            <ol className="m-0 mt-1 grid list-none grid-cols-[auto_minmax(0,1fr)] gap-x-4 p-0">
              {briefs.map((brief) => (
                <li
                  key={brief.id}
                  className={cn(
                    "group/piece relative col-span-2 grid grid-cols-subgrid items-baseline border-border py-3 not-last:border-b",
                    // On a phone three, and the rest behind the link.
                    briefsHref && "@max-2xl:[&:nth-child(n+4)]:hidden",
                  )}
                >
                  <a href={brief.href} className={cn(cover, "min-w-0 leading-6")}>
                    {brief.title}
                  </a>
                  <span className="-order-1 text-muted-foreground text-sm/6 tabular-nums">
                    {when(brief.published)}
                  </span>
                </li>
              ))}
            </ol>
            {briefsHref && (
              <Link href={briefsHref} className="mt-2 inline-block text-sm/6">
                {labels.allBriefs}
              </Link>
            )}
          </div>
        )}

        {opinions.length > 0 && (
          <div className="min-w-0 border-border border-t pt-5 @5xl:border-t-0 @5xl:ps-8 @5xl:pt-0">
            <SectionItemTitle className={zone}>{labels.opinions}</SectionItemTitle>
            <ul className="m-0 mt-1 list-none p-0">
              {opinions.map((piece) => {
                const author = piece.authors[0];
                const face = author && portraits[author.id];
                return (
                  <li key={piece.id} className="border-border py-5 not-last:border-b first:pt-3">
                    <LinkArea
                      render={<article />}
                      className="flex min-w-0 flex-col items-start *:max-w-full"
                    >
                      <ArticleTitle
                        article={piece}
                        headingLevel={below}
                        className="text-pretty text-xl/7 tracking-tight"
                      />
                      <div className="order-first mb-3 flex min-w-0 items-center gap-x-3">
                        {face && <Avatar className="size-12 print:hidden">{face}</Avatar>}
                        {facts(piece)}
                      </div>
                      <ArticleSummary article={piece} lines={5} className="mt-2" />
                    </LinkArea>
                  </li>
                );
              })}
            </ul>
          </div>
        )}
      </div>

      {bands.map(({ topic, pieces: [first, ...others] }, at) => {
        const isMirrored = at % 2 === 1;
        return (
          first && (
            <div key={topic.id} className="mt-10 border-foreground border-t pt-4 @5xl:mt-14">
              <SectionItemTitle className="text-2xl/8 tracking-tight">
                <Link href={topic.href} variant="quiet" tone="default">
                  {topic.name}
                  <ChevronRightIcon
                    aria-hidden="true"
                    className="ms-1 inline size-5 align-[-0.125em] text-muted-foreground rtl:rotate-180"
                  />
                </Link>
              </SectionItemTitle>
              <div
                className={cn(
                  "mt-4 grid grid-cols-1 gap-y-6",
                  isMirrored
                    ? "@5xl:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]"
                    : "@5xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]",
                )}
              >
                <LinkArea
                  render={<article />}
                  className={cn(
                    "grid grid-cols-1 gap-x-8 gap-y-4 @2xl:grid-cols-2 print:grid-cols-1",
                    isMirrored ? "@5xl:ps-8" : "@5xl:pe-8",
                  )}
                >
                  <div className="order-last flex min-w-0 flex-col items-start *:max-w-full">
                    <ArticleTitle
                      article={first}
                      headingLevel={below}
                      className="text-pretty text-2xl/[1.2] tracking-tight"
                    />
                    <ArticleSummary article={first} lines={4} className="mt-2" />
                    {facts(first, "mt-3")}
                  </div>
                  {first.media !== null && (
                    <ArticleMedia
                      article={first}
                      className={cn("print:hidden", isMirrored && "@2xl:order-last")}
                    >
                      {first.media}
                    </ArticleMedia>
                  )}
                </LinkArea>
                <ul
                  className={cn(
                    "m-0 min-w-0 list-none border-border p-0 @max-5xl:border-t @max-5xl:pt-1",
                    isMirrored
                      ? "@5xl:-order-1 @5xl:border-e @5xl:pe-8"
                      : "@5xl:border-s @5xl:ps-8",
                  )}
                >
                  {others.map((piece) => (
                    <li
                      key={piece.id}
                      className="border-border py-3.5 not-last:border-b @5xl:first:pt-0"
                    >
                      {row(piece)}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          )
        );
      })}
    </Section>
  );
}
