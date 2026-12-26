import { cn } from "cn";
import {
  formatArticleDate,
  formatDate,
  Link,
  PersonMedia,
  Section,
  type SectionProps,
  SectionTitle,
  ShowMore,
  sortArticles,
} from "glowyx-ui";
import { RssIcon } from "lucide-react";
import {
  type AuthorPiece,
  labels as ourLabels,
  locale as ourLocale,
  person as ourPerson,
  pieces as ourPieces,
  type Writer,
} from "./blog-author-data";
import { BlogAuthorLinks } from "./blog-author-links";
import { BlogAuthorList } from "./blog-author-list";

/**
 * Up to so many letters are simply shown. More get a button that folds them, whose place has to be
 * kept free until the page has measured them: below a short text everything would move up then.
 */
const SHORT = 320;

export interface BlogAuthorProps extends Omit<SectionProps, "title" | "children"> {
  person?: Writer;
  pieces?: readonly AuthorPiece[];
  /** How many of the newest have a picture and a summary. The older ones have one line each. */
  first?: number;
  locale?: string;
  /** Where the paper is, for dates that have a time: "Europe/London". */
  timeZone?: string;
  labels?: Partial<typeof ourLabels>;
}

/** One writer: who they are, what they are on, and everything they wrote. */
export function BlogAuthor({
  person = ourPerson,
  pieces,
  first = 5,
  headingLevel = 1,
  locale = ourLocale,
  timeZone,
  labels: ownLabels,
  ...props
}: BlogAuthorProps) {
  const labels = { ...ourLabels, ...ownLabels };
  const { name, role, bio, until, desk, feed, picture, links = [] } = person;
  const all = pieces ?? ourPieces;
  const oldest = sortArticles(all as Parameters<typeof sortArticles>[0], "oldest", { timeZone })[0];
  const hasLeft = until !== undefined;
  const paragraphs = bio?.split(/\n\s*\n/).map((paragraph) => (
    <p key={paragraph} className="text-pretty text-muted-foreground not-first:mt-3 @5xl:text-sm/6">
      {paragraph}
    </p>
  ));
  return (
    <Section headingLevel={headingLevel} {...props}>
      <div className="grid grid-cols-1 gap-y-12 @5xl:grid-cols-[17rem_minmax(0,1fr)] @5xl:gap-x-20">
        <div
          // It comes along only where all of it fits into the window, and stops as soon as the text is open.
          className="grid min-w-0 grid-cols-[minmax(4.5rem,7.5rem)_minmax(0,1fr)] content-start items-center gap-x-5 gap-y-5 @max-[14rem]:grid-cols-1 @5xl:block @5xl:self-start @5xl:[@media(min-height:46rem)]:not-has-[[aria-expanded=true]]:sticky @5xl:top-[calc(var(--glowyx-sticky-top,var(--glowyx-inset-top,0px))+2rem)]"
        >
          {picture && (
            <PersonMedia person={person} ratio="1/1" className="w-full @5xl:mb-6 @5xl:w-48" />
          )}
          <div className={cn("min-w-0", !picture && "col-span-full")}>
            <SectionTitle className="text-3xl/tight tracking-tight @5xl:text-4xl/tight">
              {name}
            </SectionTitle>
            {role && <p className="mt-1 text-foreground">{role}</p>}
            <p className="mt-1 text-muted-foreground text-sm/6" suppressHydrationWarning>
              {hasLeft
                ? labels.left(formatDate(until, { locale, dateStyle: "long" }))
                : oldest &&
                  labels.count(
                    all.length,
                    formatArticleDate(oldest.published, {
                      locale,
                      timeZone,
                      parts: { year: "numeric" },
                    }),
                  )}
            </p>
          </div>
          {bio &&
            (bio.length > SHORT ? (
              <ShowMore
                lines={8}
                tolerance={2}
                moreLabel={labels.more}
                lessLabel={labels.less}
                hiddenLabel={labels.about(name)}
                className="col-span-full max-w-prose @5xl:mt-5"
              >
                {paragraphs}
              </ShowMore>
            ) : (
              <div className="col-span-full max-w-prose @5xl:mt-5">{paragraphs}</div>
            ))}
          {!hasLeft && desk && (
            <div className="col-span-full max-w-prose border-foreground border-t-2 pt-3 text-sm/6 @5xl:mt-6">
              <p className="font-medium text-foreground">{labels.desk}</p>
              <p className="text-pretty text-muted-foreground">{desk}</p>
            </div>
          )}
          {!hasLeft && (links.length > 0 || feed) && (
            <div className="col-span-full flex flex-wrap items-center gap-x-4 gap-y-2 @5xl:mt-5">
              {links.length > 0 && (
                <BlogAuthorLinks person={person} labels={ownLabels} className="-ms-2" />
              )}
              {feed && (
                <Link href={feed} className="min-w-0 text-sm/6">
                  <RssIcon aria-hidden="true" className="me-1.5 inline size-3.5 align-[-0.125em]" />
                  {labels.feed(name)}
                </Link>
              )}
            </div>
          )}
        </div>
        <BlogAuthorList
          person={person.id}
          pieces={pieces}
          first={first}
          headingLevel={headingLevel}
          locale={locale}
          timeZone={timeZone}
          labels={ownLabels}
        />
      </div>
    </Section>
  );
}
