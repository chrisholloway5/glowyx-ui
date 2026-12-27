import { cn } from "cn";
import {
  buttonVariants,
  Figure,
  FigureCaption,
  Link,
  LinkArea,
  LinkOverlay,
  SampleNotice,
  Section,
  SectionActions,
  SectionDescription,
  SectionItemTitle,
  type SectionProps,
  SectionTitle,
  TestimonialFigure,
  TestimonialPerson,
  TestimonialSource,
  TestimonialText,
} from "glowyx-ui";
import { ArrowLeftIcon } from "lucide-react";
import { type CSSProperties, type ReactNode, useId } from "react";
import {
  type CaseChapter,
  type CaseCustomer,
  type CaseFact,
  type CaseResult,
  type FurtherCase,
  back as ourBack,
  call as ourCall,
  chapters as ourChapters,
  customer as ourCustomer,
  facts as ourFacts,
  labels as ourLabels,
  locale as ourLocale,
  more as ourMore,
  paper as ourPaper,
  picture as ourPicture,
  pictures as ourPictures,
  results as ourResults,
  text,
} from "./case-study-data";

export interface CaseStudyProps extends Omit<SectionProps, "title" | "children" | "results"> {
  back?: { label: string; href: string } | null;
  customer?: CaseCustomer;
  title?: ReactNode;
  description?: ReactNode;
  picture?: ReactNode;
  /** A player in place of the picture, shown whole: a `video` with `controls`, or one of your own. */
  film?: ReactNode;
  /** One to three, or an empty list. */
  results?: readonly CaseResult[];
  facts?: readonly CaseFact[];
  /** Three is a good number: how it was, what you did, what came of it. */
  chapters?: readonly CaseChapter[];
  /** One to four. */
  pictures?: readonly { picture: ReactNode; caption?: string }[];
  call?: { title: string; text?: string; label: string; href: string } | null;
  more?: readonly FurtherCase[];
  /** Stands on paper alone. */
  paper?: string | null;
  locale?: string;
  labels?: Partial<typeof ourLabels>;
}

/** The two sides of the page: five of twelve columns for the facts, seven for what is told. */
const split =
  "@5xl/section:grid-cols-[minmax(0,calc(41.667%-1.167rem))_minmax(0,1fr)] @5xl/section:gap-x-8";

/** A letter of Chinese, Japanese or Korean is as wide as two. */
const lengthOf = (title: string) =>
  title.replace(/[\u3000-\u9fff\uac00-\ud7af\uff00-\uffef]/g, "xx").length;

/** The more there is to read, the smaller, worked out from the words, so that a server writes the same. */
function sizeOf(title: ReactNode): string {
  const length = typeof title === "string" ? lengthOf(title) : 60;
  if (length > 90) return "text-3xl/tight @2xl:text-4xl/tight @5xl:text-5xl/[1.1]";
  if (length > 40) return "text-4xl/[1.1] @2xl:text-5xl/[1.08] @5xl:text-6xl/[1.05]";
  return "text-4xl/[1.1] @2xl:text-6xl/[1.05] @5xl:text-7xl/[1.02]";
}

/** One customer's story as a page: what happened, what was measured, how it went, and who can tell more. */
export function CaseStudy({
  back = ourBack,
  customer = ourCustomer,
  title = text.title,
  description = text.description,
  picture = ourPicture,
  film,
  results = ourResults,
  facts = ourFacts,
  chapters = ourChapters,
  pictures = ourPictures,
  call = ourCall,
  more = ourMore,
  paper = ourPaper,
  locale = ourLocale,
  labels: ownLabels,
  headingLevel = 1,
  className,
  ...props
}: CaseStudyProps) {
  const labels = { ...ourLabels, ...ownLabels };
  const moreId = useId();
  for (const { basis, label } of results) if (!basis) warnAboutBasis(label);
  const known = facts
    .map((fact) => ({ ...fact, lines: [fact.value].flat().filter(Boolean) }))
    .filter(({ lines }) => lines.length > 0);
  const Further = `h${Math.min(headingLevel + 2, 6)}` as "h3";
  const hasFacts = known.length > 0;

  return (
    <Section
      headingLevel={headingLevel}
      spacing="sm"
      {...props}
      // Paper has edges of its own.
      className={cn("print:py-0", className)}
    >
      <article className="grid min-w-0 grid-cols-1 gap-12 @5xl:gap-20 print:gap-6">
        <header className="min-w-0">
          {back && (
            <Link
              href={back.href}
              standalone
              variant="quiet"
              tone="muted"
              className="mb-6 print:hidden"
            >
              <span className="inline-flex min-w-0 items-center gap-1.5">
                <ArrowLeftIcon aria-hidden="true" className="size-4 shrink-0 rtl:-scale-x-100" />
                <span className="min-w-0">{back.label}</span>
              </span>
            </Link>
          )}
          <SectionTitle
            className={cn(
              "max-w-[14em] text-balance tracking-[-0.03em] print:text-3xl",
              sizeOf(title),
            )}
          >
            {title}
          </SectionTitle>
          <div className={cn("mt-8 grid grid-cols-1 gap-y-6 @5xl:mt-12 print:mt-4", split)}>
            <div className="flex min-w-0 flex-col items-start gap-2 *:max-w-full">
              <span className="sr-only">{labels.customer}: </span>
              {customer.logo ??
                (customer.name && <p className="font-semibold text-lg">{customer.name}</p>)}
              <p className="text-muted-foreground">{customer.about}</p>
              {customer.sample && <SampleNotice>{labels.sample}</SampleNotice>}
            </div>
            {description && (
              <SectionDescription className="not-first:mt-0 @5xl:text-xl/8 print:text-base/6">
                {description}
              </SectionDescription>
            )}
          </div>
        </header>
        {film ? (
          <div className="min-w-0 *:h-auto *:w-full print:hidden">{film}</div>
        ) : (
          picture && (
            <div className="aspect-3/2 min-w-0 overflow-hidden rounded-lg bg-muted *:size-full *:object-cover @max-2xl:mx-[calc(-1*var(--glowyx-container-reach,0px))] @max-2xl:rounded-none @2xl:aspect-21/9 print:aspect-[7/2]">
              {picture}
            </div>
          )
        )}
        {results.length > 0 && <Results results={results} label={labels.results} />}
        <div
          className={cn(
            "grid min-w-0 grid-cols-1 gap-y-12 border-foreground border-t pt-8 print:gap-y-5 print:pt-4",
            hasFacts && split,
          )}
        >
          {hasFacts && (
            <div className="min-w-0 self-start @5xl:[@media(min-height:40rem)]:sticky @5xl:[@media(min-height:40rem)]:top-[calc(var(--glowyx-sticky-top,var(--glowyx-inset-top,0px))+2rem)]">
              <Facts facts={known} label={labels.facts} />
              {chapters.length > 1 && (
                <nav aria-label={labels.chapters} className="mt-10 @max-5xl:hidden print:hidden">
                  <ul className="m-0 flex list-none flex-col items-start gap-1 p-0">
                    {chapters.map(({ id, title: name }) => (
                      <li key={id} className="min-w-0 max-w-full">
                        <Link
                          href={`#${id}`}
                          variant="quiet"
                          tone="muted"
                          className="inline-block py-1"
                        >
                          {name}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </nav>
              )}
            </div>
          )}
          <div className="grid min-w-0 grid-cols-1 gap-12 @5xl:gap-16 print:gap-5">
            {chapters.map((chapter) => (
              <Chapter key={chapter.id} chapter={chapter} labels={labels} locale={locale} />
            ))}
          </div>
        </div>
        {pictures.length > 0 && (
          <div
            style={{ "--columns": pictures.length === 4 ? 2 : pictures.length } as CSSProperties}
            className="grid min-w-0 grid-cols-1 gap-8 @2xl:grid-cols-[repeat(var(--columns),minmax(0,1fr))]"
          >
            {pictures.map(({ picture: one, caption }, index) => (
              // biome-ignore lint/suspicious/noArrayIndexKey: a picture has no other name, and keeps its place.
              <Figure key={index} className="min-w-0 break-inside-avoid">
                <div
                  className={cn(
                    "aspect-3/2 overflow-hidden rounded-lg bg-muted *:size-full *:object-cover print:aspect-[5/2]",
                    pictures.length === 1 && "@2xl:aspect-21/9",
                  )}
                >
                  {one}
                </div>
                {caption && <FigureCaption>{caption}</FigureCaption>}
              </Figure>
            ))}
          </div>
        )}
        {paper && (
          <p className="hidden border-foreground border-t pt-3 text-sm print:block">{paper}</p>
        )}
      </article>
      {(call || more.length > 0) && (
        <div className="mt-16 grid min-w-0 grid-cols-1 gap-16 @5xl:mt-24 print:hidden">
          {call && (
            <div
              className={cn(
                "grid min-w-0 grid-cols-1 gap-y-5 border-foreground border-t pt-8",
                split,
              )}
            >
              <SectionItemTitle className="text-balance text-3xl/tight tracking-tight @5xl:text-4xl/tight">
                {call.title}
              </SectionItemTitle>
              <div className="min-w-0">
                {call.text && (
                  <p className="max-w-[55ch] text-pretty text-lg text-muted-foreground">
                    {call.text}
                  </p>
                )}
                <SectionActions className="mt-6 not-first:mt-6">
                  <a href={call.href} className={buttonVariants({ size: "lg" })}>
                    {call.label}
                  </a>
                </SectionActions>
              </div>
            </div>
          )}
          {more.length > 0 && (
            <div className="min-w-0">
              <SectionItemTitle id={moreId} className="border-foreground border-t pt-8">
                {labels.more}
              </SectionItemTitle>
              <ul
                aria-labelledby={moreId}
                style={{ "--columns": Math.max(2, Math.min(more.length, 3)) } as CSSProperties}
                className="m-0 mt-6 grid list-none grid-cols-1 gap-8 p-0 @2xl:grid-cols-[repeat(var(--columns),minmax(0,1fr))]"
              >
                {more.map((story) => (
                  <li key={story.href} className="min-w-0">
                    <LinkArea className="flex h-full flex-col gap-4">
                      {story.picture && (
                        <div className="aspect-3/2 overflow-hidden rounded-lg bg-muted *:size-full *:object-cover">
                          {story.picture}
                        </div>
                      )}
                      <div className="min-w-0">
                        <p className="text-muted-foreground text-sm">{story.customer}</p>
                        <Further className="mt-1 text-balance font-semibold text-xl/7 tracking-tight">
                          <LinkOverlay href={story.href} variant="quiet" tone="default">
                            {story.title}
                          </LinkOverlay>
                        </Further>
                      </div>
                    </LinkArea>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </Section>
  );
}

function Chapter({
  chapter: { id, title, paragraphs, quote },
  labels,
  locale,
}: {
  chapter: CaseChapter;
  labels: typeof ourLabels;
  locale: string;
}) {
  return (
    <div className="min-w-0">
      <SectionItemTitle
        id={id}
        className="scroll-mt-[calc(max(0px,var(--glowyx-sticky-top,var(--glowyx-inset-top,0px))-var(--glowyx-kept-top,0px))+2rem)] text-2xl/8 tracking-tight @5xl:text-3xl/9 print:break-after-avoid print:text-lg"
      >
        {title}
      </SectionItemTitle>
      <div className="mt-4 flex max-w-[62ch] flex-col gap-4 text-pretty text-base/7 @2xl:text-lg/8 print:mt-1 print:max-w-none print:gap-2 print:text-sm/5">
        {paragraphs.map((paragraph, index) => (
          // biome-ignore lint/suspicious/noArrayIndexKey: a paragraph has no other name, and keeps its place.
          <p key={index}>{paragraph}</p>
        ))}
      </div>
      {quote && (
        <TestimonialFigure
          quote={quote}
          size="lg"
          marks="language"
          locale={locale}
          labels={{ sample: labels.sample, separator: labels.separator }}
          className="mt-12 h-auto items-start break-inside-avoid border-border border-t pt-8 @5xl:mt-16 print:mt-4 print:pt-3"
        >
          <TestimonialText className="print:text-lg/6" />
          <TestimonialPerson picture="start">
            <TestimonialSource />
          </TestimonialPerson>
        </TestimonialFigure>
      )}
    </div>
  );
}

function Facts({
  facts,
  label,
}: {
  facts: readonly (CaseFact & { lines: readonly string[] })[];
  label: string;
}) {
  // On a tablet they stand side by side, and none of them alone in the last row.
  const columns = [3, 4, 2].find((count) => facts.length % count !== 1) ?? 3;
  return (
    // biome-ignore lint/a11y/useSemanticElements: a fieldset is for questions.
    <div role="group" aria-label={label}>
      <dl
        style={{ "--columns": Math.min(columns, facts.length) } as CSSProperties}
        className="m-0 grid grid-cols-[fit-content(45%)_minmax(0,1fr)] gap-x-6 @2xl:@max-5xl:grid-cols-[repeat(var(--columns),minmax(0,1fr))] @2xl:@max-5xl:gap-y-6 print:gap-y-3"
      >
        {facts.map(({ term, href, lines }) => (
          <div
            key={term}
            className="col-span-full grid grid-cols-subgrid items-baseline border-border @max-2xl:not-last:border-b @5xl:not-last:border-b py-3 first:pt-0 @2xl:@max-5xl:col-span-1 @2xl:@max-5xl:block @2xl:@max-5xl:py-0"
          >
            <dt className="wrap-anywhere min-w-0 text-muted-foreground text-sm/6">{term}</dt>
            {lines.map((line) => (
              <dd
                key={line}
                className="wrap-anywhere col-start-2 m-0 min-w-0 font-medium print:text-sm/5"
              >
                {href ? <Link href={href}>{line}</Link> : line}
              </dd>
            ))}
          </div>
        ))}
      </dl>
    </div>
  );
}

/** How wide it is in ems, in a wide font such as Linux has, so that it can be as large as its place allows and never wraps. */
const widthOf = (value: string) =>
  Array.from(value).reduce(
    (sum, sign) =>
      sum +
      (/[\s.,:'’·|]/.test(sign)
        ? 0.35
        : /[WMm@‰]/.test(sign)
          ? 1.1
          : /[\p{Lu}w%+−\u3000-\u9fff\uac00-\ud7af]/u.test(sign)
            ? 1
            : 0.68),
    0,
  );

function Results({ results, label }: { results: readonly CaseResult[]; label: string }) {
  const widest = Math.max(1, ...results.map(({ value }) => widthOf(value)));
  return (
    // biome-ignore lint/a11y/useSemanticElements: a fieldset is for questions.
    <div role="group" aria-label={label} className="min-w-0 border-foreground border-t">
      <dl
        // All in one size: that of the widest.
        style={{ "--widest": widest.toFixed(2), "--columns": results.length } as CSSProperties}
        className="m-0 grid grid-cols-1 gap-x-8 @2xl:grid-cols-[repeat(var(--columns),minmax(0,1fr))]"
      >
        {results.map(({ value, label: what, basis }) => (
          <div
            key={`${what} ${value}`}
            // On a phone the figures stand below one another, each with its words beside it.
            className="grid min-w-0 grid-cols-1 content-start gap-x-4 border-border not-first:border-t py-5 @[20rem]:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] @2xl:not-first:border-t-0 @2xl:grid-cols-1 @2xl:pt-8 @2xl:pb-0 print:pt-4"
          >
            <dt className="min-w-0 text-pretty font-medium @[20rem]:col-start-2 @2xl:col-start-1 @2xl:row-start-2 @2xl:mt-4 @5xl:text-lg print:mt-2 print:text-sm">
              {what}
            </dt>
            <dd className="@container/value col-start-1 row-start-1 min-w-0 @max-[20rem]:mb-2 @[20rem]:row-end-3 @2xl:row-end-2">
              {/* The line is the page's and the figure has a direction of its own, or it would leave its words. */}
              <div className="whitespace-nowrap font-semibold text-[length:min(5rem,100cqi/var(--widest))] leading-none tabular-nums tracking-[-0.04em] print:text-3xl">
                <bdi>{value}</bdi>
              </div>
            </dd>
            {basis && (
              <dd className="mt-1 min-w-0 text-pretty text-muted-foreground text-sm/6 @[20rem]:col-start-2 @2xl:col-start-1 print:text-xs">
                {basis}
              </dd>
            )}
          </div>
        ))}
      </dl>
    </div>
  );
}

/** What a bundler puts in: this file must compile without Node's types. */
declare const process: { env: { NODE_ENV?: string } };

const warned = new Set<string>();

/** Says once for each that a figure stands there without what it was measured against. */
function warnAboutBasis(label: string): void {
  try {
    if (process.env.NODE_ENV === "production") return;
  } catch {
    // No bundler, so no process: nobody is developing here.
    return;
  }
  if (warned.has(label)) return;
  warned.add(label);
  console.warn(
    `CaseStudy: the result "${label}" has no basis. Say against what it was measured, or over what time: without that, readers take it for a claim.`,
  );
}
