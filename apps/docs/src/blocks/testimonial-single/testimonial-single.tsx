"use client";

import { cn } from "cn";
import {
  Link,
  Section,
  type SectionProps,
  type Testimonial,
  TestimonialFigure,
  TestimonialPerson,
  TestimonialSource,
  TestimonialText,
} from "glowyx-ui";
import { ArrowRightIcon } from "lucide-react";
import type { ReactNode } from "react";
import {
  labels as ourLabels,
  locale as ourLocale,
  logo as ourLogo,
  portrait as ourPortrait,
  quote as ourQuote,
  story as ourStory,
} from "./testimonial-single-data";

export interface TestimonialSingleProps extends Omit<SectionProps, "title" | "children"> {
  quote?: Testimonial;
  /** `center` is a pause in the page. `portrait` has a tall picture of the person beside their words. */
  look?: "center" | "portrait";
  /** Stands above the words. */
  logo?: ReactNode;
  /** For the look `portrait`: an `img`, or your framework's image. It fills a box of 4 by 5. */
  portrait?: ReactNode;
  story?: { label: string; href: string } | null;
  locale?: string;
  labels?: Partial<typeof ourLabels>;
}

/**
 * The more there is to read, the smaller. It is worked out from the words, so a server writes the same and
 * nothing shrinks later. A letter of Chinese, Japanese or Korean is as wide as two.
 */
function sizeOf(text: string): string {
  const length = text.replace(/[\u3000-\u9fff\uac00-\ud7af\uff00-\uffef]/g, "xx").length;
  if (length <= 150) return "text-2xl/snug @2xl:text-4xl/tight @5xl:text-5xl/tight tracking-tight";
  if (length <= 280) return "text-xl/snug @2xl:text-3xl/snug @5xl:text-4xl/snug tracking-tight";
  return "text-lg/relaxed @2xl:text-xl/relaxed @5xl:text-2xl/relaxed";
}

/** The highlight as a pen draws it: a full block of this size would lie over the line above. */
const pen =
  "[&_mark]:bg-transparent [&_mark]:bg-[linear-gradient(to_top,color-mix(in_oklab,var(--primary)_30%,transparent)_36%,transparent_36%)]";

/** The first mark stands outside, so that the letters are in line. */
const hanging = "[&>*]:before:ms-[-0.36em]";

/** One strong quote alone, large, with who said it. */
export function TestimonialSingle({
  quote = ourQuote,
  look = "center",
  logo = ourLogo,
  portrait = ourPortrait,
  story = ourStory,
  locale = ourLocale,
  labels: ownLabels,
  ...props
}: TestimonialSingleProps) {
  const labels = { ...ourLabels, ...ownLabels };
  const isCenter = look === "center";
  const figure = (
    <TestimonialFigure
      quote={quote}
      size="lg"
      marks="language"
      locale={locale}
      labels={labels}
      className={cn(
        "max-w-full",
        // On a phone, lines that begin anywhere are hard to read.
        isCenter && "@2xl:mx-auto @2xl:max-w-4xl @2xl:items-center @2xl:text-center",
        !isCenter && "h-auto",
      )}
    >
      {logo}
      <TestimonialText
        className={cn(sizeOf(quote.text), pen, hanging, isCenter && "@2xl:[&>*]:before:ms-0")}
      />
      <TestimonialPerson
        picture={isCenter ? "start" : "none"}
        className={cn(isCenter && "@2xl:w-auto @2xl:text-start")}
      >
        <TestimonialSource />
        {story && (
          <Link
            href={story.href}
            standalone
            className="mt-1"
            icon={<ArrowRightIcon className="rtl:-scale-x-100" />}
          >
            {story.label}
          </Link>
        )}
      </TestimonialPerson>
    </TestimonialFigure>
  );

  return (
    <Section aria-label={labels.name} {...props}>
      {isCenter ? (
        figure
      ) : (
        <div className="grid grid-cols-1 items-center gap-8 @2xl:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] @2xl:gap-12 @5xl:grid-cols-[minmax(0,5fr)_minmax(0,8fr)] @5xl:gap-20">
          <div className="aspect-4/5 w-full overflow-hidden rounded-xl bg-muted @max-2xl:max-w-56 *:size-full *:object-cover">
            {portrait}
          </div>
          {figure}
        </div>
      )}
    </Section>
  );
}
