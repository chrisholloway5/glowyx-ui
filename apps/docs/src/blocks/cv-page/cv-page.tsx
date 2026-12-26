import { cn } from "cn";
import { formatDate, Section, type SectionProps, SectionTitle } from "glowyx-ui";
import { type ReactNode, useId } from "react";
import { CvPageContact } from "./cv-page-contact";
import {
  type CvGap,
  type CvPost,
  type Month,
  email as ourEmail,
  labels as ourLabels,
  languages as ourLanguages,
  locale as ourLocale,
  papers as ourPapers,
  portrait as ourPortrait,
  posts as ourPosts,
  references as ourReferences,
  site as ourSite,
  skills as ourSkills,
  training as ourTraining,
  text,
} from "./cv-page-data";

export interface CvPageProps extends Omit<SectionProps, "title" | "children"> {
  /** `2` on a page that has its h1 already. */
  headingLevel?: 1 | 2;
  name?: string;
  trade?: string;
  place?: ReactNode;
  /** Two or three lines on what you do best. */
  summary?: ReactNode;
  portrait?: ReactNode;
  email?: string | null;
  site?: string | null;
  /** Shows telephone and address on the page too. Without it they are on paper and in the contact file. */
  showPrivate?: boolean;
  posts?: readonly (CvPost | CvGap)[];
  /** How many posts are told in full. Older ones get a line each. */
  full?: number;
  skills?: typeof ourSkills;
  languages?: typeof ourLanguages;
  training?: typeof ourTraining;
  papers?: typeof ourPapers;
  references?: ReactNode;
  labels?: Partial<typeof ourLabels>;
  locale?: string;
}

const isGap = (entry: CvPost | CvGap): entry is CvGap => "gap" in entry;

/** Months since the year 0. */
const count = (month: Month) => {
  const [year = 0, at = 1] = month.split("-").map(Number);
  return year * 12 + at - 1;
};

/** Both months count: from March to February is a year. */
function lengthOf(from: Month, to: Month): [years: number, months: number] {
  const months = Math.max(1, count(to) - count(from) + 1);
  return [Math.floor(months / 12), months % 12];
}

const Year = ({ month }: { month: Month }) => <time dateTime={month}>{month.slice(0, 4)}</time>;

function Years({ from, to, since }: { from: Month; to?: Month | undefined; since: string }) {
  if (!to)
    return (
      <>
        {since} <Year month={from} />
      </>
    );
  return (
    <>
      <Year month={from} />
      {from.slice(0, 4) !== to.slice(0, 4) && (
        <>
          –<Year month={to} />
        </>
      )}
    </>
  );
}

/** What stands at the end of the sheet, or below the posts. */
function Group({
  title,
  Heading,
  className,
  children,
}: {
  title: string;
  Heading: "h2" | "h3";
  className?: string;
  children: ReactNode;
}) {
  return (
    <div className={cn("min-w-0", className)}>
      <Heading className="mb-3 border-border border-b pb-2 font-semibold text-[1.0667em]">
        {title}
      </Heading>
      {children}
    </div>
  );
}

/** One person's working life on one page: to read in a minute, and to print on two sheets. */
export function CvPage({
  headingLevel = 1,
  name = text.name,
  trade = text.trade,
  place = text.place,
  summary = text.summary,
  portrait = ourPortrait,
  email = ourEmail,
  site = ourSite,
  showPrivate = false,
  posts = ourPosts,
  full = 4,
  skills = ourSkills,
  languages = ourLanguages,
  training = ourTraining,
  papers = ourPapers,
  references = ourReferences,
  labels: ownLabels,
  locale = ourLocale,
  className,
  ...props
}: CvPageProps) {
  const id = useId();
  const labels = { ...ourLabels, ...ownLabels };
  const Part = headingLevel === 1 ? "h2" : "h3";
  const Post = headingLevel === 1 ? "h3" : "h4";

  // The gaps between posts that are told in full stand among them.
  const ends = posts.flatMap((entry, at) => (isGap(entry) ? [] : [at]));
  const cut = ends.length > full ? (ends[full] ?? posts.length) : posts.length;
  const told = posts.slice(0, cut);
  const earlier = posts.slice(cut).filter((entry) => !isGap(entry)) as CvPost[];

  const hasSide = [skills, languages, training, papers].some((list) => list.length > 0);

  return (
    <Section
      headingLevel={headingLevel}
      tone="muted"
      {...props}
      className={cn("print:bg-transparent print:py-0", className)}
    >
      <div className="relative mx-auto max-w-[52rem] @min-[48rem]/section:mt-10 print:m-0 print:max-w-none">
        <div
          id={`${id}-sheet`}
          className={cn(
            "text-[0.9375rem]/[1.6] text-foreground @2xl/section:rounded-xl @2xl/section:border @2xl/section:border-border @2xl/section:p-10 @2xl/section:shadow-sm @4xl/section:p-14",
            // A sheet lies above its ground, so in the dark it is the lighter one of the two.
            "@2xl/section:bg-[color-mix(in_oklab,var(--foreground)_calc(var(--glow-dark,0)*8%),var(--card))]",
            // Black on white, from a dark page too, and without the edges that the paper has itself.
            "print:rounded-none! print:border-0! print:bg-white! print:p-0! print:text-[9.75pt]/[1.45] print:shadow-none! print:[--border:#bbb] print:[--foreground:#000] print:[--muted-foreground:#444]",
            "print:[&_:is(h1,h2,h3,h4)]:break-after-avoid",
          )}
        >
          <div className="flex items-start gap-x-8">
            <div className="flex min-w-0 grow flex-col">
              <SectionTitle size="lg">{name}</SectionTitle>
              {trade && <p className="mt-1 text-[1.2em] text-muted-foreground">{trade}</p>}
              <CvPageContact
                sheet={`${id}-sheet`}
                name={name}
                trade={trade}
                place={place}
                email={email}
                site={site}
                showPrivate={showPrivate}
                labels={{ contact: labels.contact, print: labels.print, save: labels.save }}
              />
            </div>
            {portrait && (
              <div className="aspect-square w-20 shrink-0 overflow-hidden rounded-lg bg-muted *:size-full *:object-cover @min-[40rem]/section:w-28">
                {portrait}
              </div>
            )}
          </div>
          {summary && (
            <p className="mt-7 max-w-[62ch] text-pretty text-[1.1333em]/[1.55]">{summary}</p>
          )}

          <div
            className={cn(
              "mt-9 grid grid-cols-1 gap-x-12 gap-y-9 empty:hidden print:mt-6 print:gap-x-9",
              posts.length > 0 &&
                hasSide &&
                "@min-[40rem]/section:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]",
            )}
          >
            {posts.length > 0 && (
              <Group title={labels.posts} Heading={Part}>
                <ol className="m-0 list-none p-0 empty:hidden">
                  {told.map((entry) => (
                    <li
                      key={isGap(entry) ? entry.from : `${entry.from} ${entry.role} ${entry.firm}`}
                      className="grid break-inside-avoid grid-cols-1 gap-x-4 not-last:mb-6 @min-[40rem]/section:grid-cols-[6em_minmax(0,1fr)] print:not-last:mb-4"
                    >
                      <div className="text-muted-foreground tabular-nums">
                        <Years from={entry.from} to={entry.to} since={labels.since} />
                        {entry.to && (
                          <span className="text-[0.8667em] @min-[40rem]/section:block @max-[40rem]/section:before:content-['_·_']">
                            {labels.length(...lengthOf(entry.from, entry.to))}
                          </span>
                        )}
                      </div>
                      {isGap(entry) ? (
                        <p className="text-muted-foreground">{entry.gap}</p>
                      ) : (
                        <div className="min-w-0">
                          <Post className="font-semibold">
                            {entry.role}
                            <span className="block font-normal">
                              {[entry.firm, entry.place].filter(Boolean).join(", ")}
                            </span>
                          </Post>
                          {entry.results && entry.results.length > 0 && (
                            <ul className="mt-1.5 list-none space-y-1 p-0 text-muted-foreground">
                              {entry.results.map((result) => (
                                <li key={result} className="text-pretty">
                                  {result}
                                </li>
                              ))}
                            </ul>
                          )}
                        </div>
                      )}
                    </li>
                  ))}
                </ol>
                {earlier.length > 0 && (
                  <>
                    <Post className="mt-7 mb-2 font-semibold">{labels.earlier}</Post>
                    <ol className="m-0 list-none space-y-1 p-0">
                      {earlier.map((post) => (
                        <li
                          key={`${post.from} ${post.role} ${post.firm}`}
                          className="grid break-inside-avoid grid-cols-1 gap-x-4 @min-[40rem]/section:grid-cols-[6em_minmax(0,1fr)]"
                        >
                          <span className="text-muted-foreground tabular-nums">
                            <Years from={post.from} to={post.to} since={labels.since} />
                          </span>
                          <span className="min-w-0">
                            {[post.role, post.firm, post.place].filter(Boolean).join(", ")}
                          </span>
                        </li>
                      ))}
                    </ol>
                  </>
                )}
              </Group>
            )}

            {hasSide && (
              <div className="grid min-w-0 content-start gap-y-9 print:gap-y-6">
                {skills.length > 0 && (
                  <Group title={labels.skills} Heading={Part}>
                    <dl className="m-0 space-y-3">
                      {skills.map((skill) => (
                        <div key={skill.name} className="break-inside-avoid">
                          <dt className="font-medium">{skill.name}</dt>
                          {skill.example && (
                            <dd className="m-0 text-pretty text-muted-foreground">
                              {skill.example}
                            </dd>
                          )}
                        </div>
                      ))}
                    </dl>
                  </Group>
                )}
                {languages.length > 0 && (
                  <Group title={labels.languages} Heading={Part} className="break-inside-avoid">
                    <dl className="m-0 space-y-1">
                      {languages.map((language) => (
                        <div key={language.name} className="flex flex-wrap justify-between gap-x-4">
                          <dt className="wrap-anywhere min-w-0 font-medium">{language.name}</dt>
                          <dd className="wrap-anywhere m-0 min-w-0 text-muted-foreground">
                            {language.level}
                          </dd>
                        </div>
                      ))}
                    </dl>
                  </Group>
                )}
                {training.length > 0 && (
                  <Group title={labels.training} Heading={Part}>
                    <ul className="m-0 list-none space-y-3 p-0">
                      {training.map((course) => (
                        <li key={course.name} className="break-inside-avoid">
                          <span className="block font-medium">{course.name}</span>
                          <span className="text-muted-foreground">
                            <time dateTime={String(course.year)}>{course.year}</time>
                            {course.at && `, ${course.at}`}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </Group>
                )}
                {papers.length > 0 && (
                  <Group title={labels.papers} Heading={Part} className="break-inside-avoid">
                    <ul className="m-0 list-none space-y-1 p-0">
                      {papers.map((paper) => (
                        <li key={paper.name}>
                          <span className="font-medium">{paper.name}</span>
                          {paper.until && (
                            <span className="text-muted-foreground">
                              , {labels.until}{" "}
                              <time dateTime={paper.until} suppressHydrationWarning>
                                {formatDate(paper.until, { locale, dateStyle: "medium" })}
                              </time>
                            </span>
                          )}
                        </li>
                      ))}
                    </ul>
                  </Group>
                )}
              </div>
            )}
          </div>
          {references && (
            <Group
              title={labels.references}
              Heading={Part}
              className="mt-9 break-inside-avoid print:mt-6"
            >
              <p className="max-w-[62ch] text-pretty text-muted-foreground">{references}</p>
            </Group>
          )}
        </div>
      </div>
    </Section>
  );
}
