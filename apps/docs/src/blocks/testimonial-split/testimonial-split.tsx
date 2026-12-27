import { cn } from "cn";
import {
  Link,
  type Person,
  PersonMedia,
  Section,
  type SectionProps,
  type Testimonial,
  TestimonialFigure,
  TestimonialPerson,
  TestimonialSource,
  TestimonialText,
} from "glowyx-ui";
import { ArrowRightIcon } from "lucide-react";
import type { CSSProperties, ReactNode } from "react";
import {
  type MeasuredResult,
  labels as ourLabels,
  locale as ourLocale,
  logo as ourLogo,
  picture as ourPicture,
  quote as ourQuote,
  results as ourResults,
  story as ourStory,
} from "./testimonial-split-data";

export interface TestimonialSplitProps
  extends Omit<SectionProps, "title" | "children" | "results"> {
  quote?: Testimonial;
  logo?: ReactNode;
  /** The large picture, as an address or an element, with the place of the face. */
  picture?: Pick<Person, "picture" | "focalPoint"> | null;
  /** The side of the picture on a wide page. */
  side?: "start" | "end";
  /** One to three. */
  results?: readonly MeasuredResult[];
  story?: { label: string; href: string } | null;
  /** The language of the date of a quote. */
  locale?: string;
  labels?: Partial<typeof ourLabels>;
}

/** What a customer says, beside a tall picture of them, and below it what was measured. */
export function TestimonialSplit({
  quote = ourQuote,
  logo = ourLogo,
  picture = ourPicture,
  side = "start",
  results = ourResults,
  story = ourStory,
  locale = ourLocale,
  labels: ownLabels,
  ...props
}: TestimonialSplitProps) {
  const labels = { ...ourLabels, ...ownLabels };
  for (const { basis, label } of results) if (!basis) warnAboutBasis(label);
  const isTurned = side === "end" && Boolean(picture);
  // The words come first in the source. Where the picture is, is a matter of columns alone.
  const words = isTurned ? "@2xl:col-start-1" : "@2xl:col-start-2";
  const below = cn(
    "@2xl:col-span-full @5xl:col-span-1",
    isTurned ? "@5xl:col-start-1" : "@5xl:col-start-2",
  );
  return (
    <Section aria-label={props["aria-labelledby"] ? undefined : labels.name} {...props}>
      <div
        className={cn(
          "grid grid-cols-1 gap-x-8 border-foreground border-t pt-8 @5xl:grid-rows-[auto_1fr_auto_auto]",
          isTurned
            ? "@2xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] @5xl:grid-cols-[minmax(0,1fr)_minmax(0,calc(41.667%-1.167rem))]"
            : "@2xl:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] @5xl:grid-cols-[minmax(0,calc(41.667%-1.167rem))_minmax(0,1fr)]",
        )}
      >
        {logo && (
          <div
            className={cn(
              "-order-2 mb-8 min-w-0 @2xl:row-start-1",
              // Without a picture it has the picture's place.
              picture ? words : "@2xl:col-start-1",
            )}
          >
            {logo}
          </div>
        )}
        <TestimonialFigure
          quote={quote}
          size="lg"
          marks="language"
          locale={locale}
          labels={{ sample: labels.sample, separator: labels.separator }}
          className={cn("items-start", words, picture ? "@2xl:row-start-2" : "@2xl:row-start-1")}
        >
          <TestimonialText
            className={cn(
              "[&>*]:before:ms-[-0.42em]",
              quote.text.length <= 220 && "@5xl:text-3xl/10",
            )}
          />
          <TestimonialPerson picture={picture ? "none" : "start"}>
            <TestimonialSource />
          </TestimonialPerson>
        </TestimonialFigure>
        {results.length > 0 && (
          <Results results={results} className={cn("@2xl:row-start-3", below)} />
        )}
        {story && (
          <p className={cn("mt-8 min-w-0 @2xl:row-start-4", below)}>
            <Link
              href={story.href}
              standalone
              className="font-medium"
              icon={<ArrowRightIcon className="rtl:-scale-x-100" />}
            >
              {story.label}
            </Link>
          </p>
        )}
        {picture && (
          <PersonMedia
            person={{ id: quote.id, name: quote.person.name, ...picture }}
            ratio="4/5"
            className={cn(
              "-order-1 mb-8 w-full self-start @max-2xl:aspect-3/2 @2xl:row-span-2 @2xl:row-start-1 @2xl:mb-0 @max-5xl:@2xl:aspect-square @5xl:row-span-4",
              isTurned ? "@2xl:col-start-2" : "@2xl:col-start-1",
            )}
          />
        )}
      </div>
    </Section>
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

function Results({
  results,
  className,
}: {
  results: readonly MeasuredResult[];
  className?: string | undefined;
}) {
  const widest = Math.max(1, ...results.map(({ value }) => widthOf(value)));
  return (
    <dl
      className={cn(
        "mt-10 grid min-w-0 grid-cols-1 gap-x-8 @2xl:grid-cols-[repeat(auto-fit,minmax(min(100%,8rem),1fr))]",
        className,
      )}
      // All in one size: that of the widest.
      style={{ "--widest": widest.toFixed(2) } as CSSProperties}
    >
      {results.map(({ value, label, basis }) => (
        <div
          key={`${label} ${value}`}
          // On a phone the figures stand below one another, each with its words beside it.
          className="grid min-w-0 grid-cols-1 content-start gap-x-4 border-border border-t py-4 @[20rem]:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] @2xl:grid-cols-1 @2xl:pb-0"
        >
          <dt className="min-w-0 text-pretty font-medium @[20rem]:col-start-2 @2xl:col-start-1 @2xl:row-start-2 @2xl:mt-3">
            {label}
          </dt>
          <dd className="@container/value col-start-1 row-start-1 min-w-0 @max-[20rem]:mb-2 @[20rem]:row-end-3 @2xl:row-end-2">
            {/* The line is the page's and the figure has a direction of its own, or it would leave its words. */}
            <div className="whitespace-nowrap font-semibold text-[length:min(2.75rem,100cqi/var(--widest))] leading-none tabular-nums tracking-[-0.03em]">
              <bdi>{value}</bdi>
            </div>
          </dd>
          {basis && (
            <dd className="mt-1 min-w-0 text-pretty text-muted-foreground text-sm/6 @[20rem]:col-start-2 @2xl:col-start-1">
              {basis}
            </dd>
          )}
        </div>
      ))}
    </dl>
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
    `TestimonialSplit: the result "${label}" has no basis. Say against what it was measured, or over what time: without that, readers take it for a claim.`,
  );
}
