import { cn } from "cn";
import {
  Badge,
  Button,
  Container,
  type ContainerProps,
  formatDate,
  Heading,
  Link,
  SearchField,
} from "glowyx-ui";
import { ChevronDownIcon } from "lucide-react";
import type { ReactNode } from "react";
import {
  type HomeChange,
  type HomeChoice,
  type HomeHelp,
  type HomePlace,
  type HomeQuestion,
  type HomeStep,
  type HomeSubject,
  changes as ourChanges,
  choices as ourChoices,
  help as ourHelp,
  labels as ourLabels,
  locale as ourLocale,
  questions as ourQuestions,
  steps as ourSteps,
  top as ourTop,
  tree as ourTree,
  text,
} from "./docs-home-page-data";
import { allPages, foldPages, placesIn } from "./docs-home-page-places";
import { DocsHomeLast, DocsHomeStepSign } from "./docs-home-page-read";

export interface DocsHomePageProps
  extends Omit<ContainerProps, "title" | "children" | "size" | "results"> {
  title?: ReactNode;
  lead?: ReactNode;
  /** All pages of the version that people read. Every link into the guide is looked up in it. */
  tree?: readonly HomeSubject[];
  /** The page with the results. It is given the words as `?q=`. `null` leaves the search out. */
  results?: string | null;
  questions?: readonly HomeQuestion[];
  /** For people who are new, in their order. */
  steps?: readonly HomeStep[];
  /** For people who know their way. */
  top?: { counted: string | null; pages: readonly HomePlace[] };
  /** One page for each language or system. */
  choices?: readonly HomeChoice[];
  changes?: readonly HomeChange[];
  help?: readonly HomeHelp[];
  /** For a layout that has a `main` already: the page then brings none. Default false. */
  inMain?: boolean;
  headingLevel?: 1 | 2 | 3 | 4;
  locale?: string;
  labels?: Partial<typeof ourLabels>;
}

const quiet =
  "rounded-sm underline-offset-4 hover:underline focus-visible:outline-(length:--glowyx-ring-width,3px) focus-visible:outline-ring focus-visible:outline-offset-2";
/** A row that a thumb finds. */
const row = cn(quiet, "flex min-h-9 items-center py-1.5 wrap-anywhere pointer-coarse:min-h-11");

/** The front door of a documentation, with a way in for people who are new and one for those who come back. */
export function DocsHomePage({
  title = text.title,
  lead = text.lead,
  tree = ourTree,
  results = "/search",
  questions: ownQuestions = ourQuestions,
  steps: ownSteps = ourSteps,
  top = ourTop,
  choices: ownChoices = ourChoices,
  changes: ownChanges = ourChanges,
  help = ourHelp,
  inMain = false,
  headingLevel = 1,
  locale = ourLocale,
  labels: ownLabels,
  className,
  ...props
}: DocsHomePageProps) {
  const labels = { ...ourLabels, ...ownLabels };
  const numbers = new Intl.NumberFormat(locale);
  const count = (value: number) => numbers.format(value);
  const questions = placesIn(tree, ownQuestions);
  const steps = placesIn(tree, ownSteps);
  const known = placesIn(tree, top.pages);
  const choices = placesIn(tree, ownChoices);
  const changes = placesIn(tree, ownChanges);
  const subjects = tree.filter(({ pages }) => pages.length > 0);
  const pages = subjects.flatMap((subject) =>
    allPages(subject.pages).map(({ title: name, href }) => ({ title: name, href })),
  );
  const minutes = steps.reduce((sum, step) => sum + (step.minutes ?? 0), 0);
  const [action, asked] = results?.split("?") ?? [];
  const Main = inMain ? "div" : "main";
  const second = Math.min(headingLevel + 1, 6) as 2;
  const third = Math.min(headingLevel + 2, 6) as 3;

  return (
    <Container size="xl" {...props} className={cn("[container:home/inline-size]", className)}>
      <Main id={inMain ? undefined : "main"} className="block py-12 @3xl/home:py-16">
        <Heading level={headingLevel} size="title-xl" className="@3xl/home:text-5xl/[1.1]">
          {title}
        </Heading>
        {lead && (
          <p className="mt-4 max-w-2xl text-pretty text-lg/7 text-muted-foreground wrap-break-word">
            {lead}
          </p>
        )}

        {results && (
          <search>
            <form
              action={action}
              method="get"
              className="mt-8 flex max-w-4xl gap-2 @max-[20rem]/home:flex-col print:hidden"
            >
              {/* A form takes away what stands behind the question mark. */}
              {[...new URLSearchParams(asked)].map(([name, value]) => (
                <input key={name} type="hidden" name={name} value={value} />
              ))}
              <SearchField
                name="q"
                required
                size="lg"
                aria-label={labels.search}
                placeholder={labels.searchHint}
                clearLabel={labels.clear}
                className="min-w-0 grow bg-background shadow-[0_0_4rem_-0.5rem_color-mix(in_oklab,var(--glow-1,transparent)_calc(var(--glow-dark,0)*50%+35%),transparent)]"
              />
              <Button type="submit" size="lg" className="shrink-0">
                {labels.send}
              </Button>
            </form>
          </search>
        )}
        {questions.length > 0 && (
          <nav aria-label={labels.questions} className="mt-3">
            <ul className="m-0 flex list-none flex-wrap gap-x-6 p-0 text-sm">
              {questions.map(({ question, href }) => (
                <li key={question} className="min-w-0">
                  <a href={href} className={cn(row, "text-muted-foreground hover:text-foreground")}>
                    {question}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        )}
        <DocsHomeLast pages={pages} label={labels.last} />

        {(steps.length > 0 || known.length > 0) && (
          <div
            className={cn(
              "mt-8 grid grid-cols-1 gap-x-16 gap-y-12 border-border border-t pt-10 @3xl/home:mt-10",
              steps.length > 0 &&
                known.length > 0 &&
                "@3xl/home:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]",
            )}
          >
            {steps.length > 0 && (
              <section className="min-w-0">
                <Heading level={second} size="title-md">
                  {labels.start}
                </Heading>
                {minutes > 0 && (
                  <p className="mt-1 text-muted-foreground" suppressHydrationWarning>
                    {labels.startLead(count(minutes))}
                  </p>
                )}
                <ol className="m-0 mt-5 list-none p-0">
                  {steps.map((step, at) => (
                    <li
                      key={step.href}
                      className="flex flex-wrap gap-x-3 border-border border-t py-4 first:border-t-0 first:pt-0"
                    >
                      <DocsHomeStepSign
                        number={count(at + 1)}
                        href={step.href}
                        opened={labels.opened}
                      />
                      {/* Where the text is very large, it goes below its number. */}
                      <div className="min-w-0 grow basis-40">
                        <a href={step.href} className={cn(quiet, "font-medium wrap-anywhere")}>
                          {step.title}
                        </a>
                        {step.text && (
                          <p className="mt-0.5 text-muted-foreground text-sm/6">{step.text}</p>
                        )}
                      </div>
                      {step.minutes !== undefined && (
                        <span
                          className="shrink-0 text-muted-foreground text-sm/6 tabular-nums"
                          suppressHydrationWarning
                        >
                          {labels.minutes(count(step.minutes))}
                        </span>
                      )}
                    </li>
                  ))}
                </ol>
              </section>
            )}
            {known.length > 0 && (
              <section className="min-w-0">
                <Heading level={second} size="title-md">
                  {labels.top}
                </Heading>
                <p className="mt-1 text-muted-foreground">{labels.topLead}</p>
                <ul className="m-0 mt-3 list-none p-0">
                  {known.map(({ href, title: name }) => (
                    <li key={href}>
                      <a href={href} className={cn(row, "font-medium")}>
                        {name}
                      </a>
                    </li>
                  ))}
                </ul>
                {top.counted && (
                  <p className="mt-2 text-muted-foreground text-sm">
                    {labels.counted}{" "}
                    <time dateTime={top.counted} suppressHydrationWarning>
                      {formatDate(top.counted, { locale, dateStyle: "long" })}
                    </time>
                  </p>
                )}
              </section>
            )}
          </div>
        )}

        {subjects.length > 0 && (
          <section className="mt-14 @3xl/home:mt-20">
            <div className="flex flex-wrap items-baseline justify-between gap-x-10 gap-y-2">
              <Heading level={second} size="title-md">
                {labels.subjects}
              </Heading>
              {choices.length > 0 && (
                <div className="flex min-w-0 flex-wrap items-center gap-x-5 text-sm">
                  <span className="text-muted-foreground">{labels.choices}</span>
                  <ul
                    aria-label={labels.choices}
                    className="m-0 flex min-w-0 list-none flex-wrap gap-x-5 p-0"
                  >
                    {choices.map(({ label, href }) => (
                      <li key={label} className="min-w-0">
                        <a href={href} className={cn(row, "font-medium")}>
                          {label}
                        </a>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
            <div
              className="mt-6 grid grid-cols-1 gap-x-10 @xl/home:grid-cols-2 @5xl/home:grid-cols-[repeat(var(--docs-subjects),minmax(0,1fr))]"
              style={{ "--docs-subjects": columnsFor(subjects.length) } as Record<string, number>}
            >
              {subjects.map((subject) => (
                <Subject
                  key={subject.title}
                  subject={subject}
                  level={third}
                  more={(all) => labels.more(count(all))}
                />
              ))}
            </div>
          </section>
        )}

        {(changes.length > 0 || help.length > 0) && (
          <div
            className={cn(
              "mt-14 grid grid-cols-1 gap-x-16 gap-y-12 @3xl/home:mt-20",
              changes.length > 0 &&
                help.length > 0 &&
                "@3xl/home:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]",
            )}
          >
            {changes.length > 0 && (
              <section className="min-w-0">
                <Heading level={second} size="title-md">
                  {labels.changes}
                </Heading>
                <ul className="m-0 mt-4 list-none p-0">
                  {changes.map(({ href, title: name, date, text: words, isNew }) => (
                    <li
                      key={`${date} ${href}`}
                      className="grid grid-cols-1 gap-x-6 border-border border-t py-4 @xl/home:grid-cols-[7rem_minmax(0,1fr)]"
                    >
                      <time
                        dateTime={date}
                        className="text-muted-foreground text-sm/6"
                        suppressHydrationWarning
                      >
                        {formatDate(date, { locale, dateStyle: "medium" })}
                      </time>
                      <div className="min-w-0">
                        <a href={href} className={cn(quiet, "font-medium wrap-anywhere")}>
                          {name}
                        </a>
                        {isNew && (
                          <Badge variant="secondary" className="ms-2 align-[0.1em]">
                            {labels.isNew}
                          </Badge>
                        )}
                        {words && <p className="mt-0.5 text-muted-foreground text-sm/6">{words}</p>}
                      </div>
                    </li>
                  ))}
                </ul>
              </section>
            )}
            {help.length > 0 && (
              <section className="min-w-0">
                <Heading level={second} size="title-md">
                  {labels.help}
                </Heading>
                <ul className="m-0 mt-4 list-none p-0">
                  {help.map(({ title: name, href, text: words }) => (
                    <li key={name} className="border-border border-t py-4">
                      <Link href={href} className="font-medium">
                        {name}
                      </Link>
                      {words && <p className="mt-0.5 text-muted-foreground text-sm/6">{words}</p>}
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </div>
        )}
      </Main>
    </Container>
  );
}

/** Three or four side by side, so that none stands alone in the last row where that can be helped. */
const columnsFor = (count: number) => Math.min(count, count % 4 === 0 || count % 3 === 1 ? 4 : 3);

interface SubjectProps {
  subject: HomeSubject;
  level: 3;
  more: (count: number) => string;
}

/** A subject and its pages. Its name is no link, as it is no page: each page is one of its own. */
function Subject({ subject: { title, lead, pages }, level, more: moreOf }: SubjectProps) {
  const { shown, more } = foldPages(pages);
  const list = (some: typeof shown) => (
    <ul className="m-0 list-none p-0 text-sm">
      {some.map(({ title: name, href }) => (
        <li key={href}>
          <a href={href} className={row}>
            {name}
          </a>
        </li>
      ))}
    </ul>
  );
  return (
    // Two rows of the grid round it, so the lists of a row begin at one height, however long the lines are.
    <div className="row-span-2 grid min-w-0 grid-rows-subgrid gap-y-0 border-border border-t pt-5 pb-8">
      <div className="min-w-0">
        <Heading level={level} size="title-sm">
          {title}
        </Heading>
        {lead && <p className="mt-1 text-pretty text-muted-foreground text-sm/6">{lead}</p>}
      </div>
      <div className="mt-2 min-w-0">
        {list(shown)}
        {more.length > 0 && (
          <details className="group/more">
            <summary
              className={cn(
                row,
                "w-fit cursor-(--glowyx-cursor-action,pointer) list-none gap-1 text-muted-foreground text-sm [&::-webkit-details-marker]:hidden",
              )}
            >
              {moreOf(more.length)}
              <ChevronDownIcon
                aria-hidden="true"
                className="size-4 transition-[rotate] duration-150 group-open/more:rotate-180 motion-reduce:transition-none"
              />
            </summary>
            {list(more)}
          </details>
        )}
      </div>
    </div>
  );
}
