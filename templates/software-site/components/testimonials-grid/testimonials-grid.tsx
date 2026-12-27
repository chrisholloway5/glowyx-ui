"use client";

import { cn } from "cn";
import {
  Button,
  Section,
  SectionDescription,
  SectionHeader,
  type SectionProps,
  SectionTitle,
  TestimonialFigure,
  TestimonialPerson,
  TestimonialSource,
  TestimonialText,
} from "glowyx-ui";
import { type ReactNode, useRef, useState } from "react";
import {
  type GridQuote,
  labels as ourLabels,
  locale as ourLocale,
  quotes as ourQuotes,
  text,
} from "./testimonials-grid-data";

export interface TestimonialsGridProps extends Omit<SectionProps, "title" | "children"> {
  title?: ReactNode;
  description?: ReactNode;
  /** Three to nine. */
  quotes?: readonly GridQuote[];
  locale?: string;
  labels?: Partial<typeof ourLabels>;
}

/** How many a phone shows at first. */
const first = 3;

/**
 * Three share a row on a wide page, and the large one takes the place of two. Where the last would stand
 * alone, the last four go in twos. Whatever is left of a row, its cards grow into it.
 */
function widthOf(quotes: readonly GridQuote[], index: number): string {
  const many = quotes.length;
  const isLarge = (quote: GridQuote | undefined) => many > 3 && quote?.featured;
  if (isLarge(quotes[index])) return "@5xl:grow-2 @5xl:basis-[calc(200%/3-1.25rem)]";
  const places = many + quotes.filter(isLarge).length;
  return places % 3 === 1 && index >= many - 4 ? "" : "@5xl:basis-[calc(100%/3-1.25rem)]";
}

/** What customers say, in cards of one height with the names in line. */
export function TestimonialsGrid({
  title = text.title,
  description = text.description,
  quotes = ourQuotes,
  locale = ourLocale,
  labels: ownLabels,
  ...props
}: TestimonialsGridProps) {
  const labels = { ...ourLabels, ...ownLabels };
  const [all, setAll] = useState(false);
  const list = useRef<HTMLUListElement>(null);

  return (
    <Section {...props}>
      <SectionHeader layout="split">
        <SectionTitle>{title}</SectionTitle>
        {description && <SectionDescription>{description}</SectionDescription>}
      </SectionHeader>
      <ul ref={list} className="flex flex-wrap @2xl:gap-5">
        {quotes.map((quote, index) => (
          <li
            key={quote.id}
            tabIndex={-1}
            className={cn(
              "min-w-0 grow basis-full rounded-sm @2xl:basis-[calc(50%-1.25rem)] focus-visible:outline-(length:--glowyx-ring-width,3px) focus-visible:outline-ring focus-visible:outline-offset-2",
              // Folded by CSS alone: the words are in the page for search engines, and wide pages never fold. Nor
              // does a page without scripts, where nobody could unfold it.
              index >= first && !all && "@max-2xl:hidden noscript:block!",
              widthOf(quotes, index),
            )}
          >
            <TestimonialFigure
              quote={quote}
              surface="card"
              locale={locale}
              labels={labels}
              className={cn(
                // On a phone a line between them, which leaves the text more room than a box does.
                "@max-2xl:rounded-none @max-2xl:border-0 @max-2xl:border-t @max-2xl:bg-transparent @max-2xl:px-0 @max-2xl:py-7 @max-2xl:shadow-none",
                quote.featured &&
                  "@2xl:border-transparent @2xl:bg-[color-mix(in_oklab,var(--primary)_10%,var(--card))]",
              )}
            >
              <TestimonialText
                maxLines={quote.featured ? undefined : 8}
                className={cn(quote.featured && "font-medium text-xl/8 @5xl:text-2xl/9")}
              />
              <TestimonialPerson>
                <TestimonialSource />
              </TestimonialPerson>
            </TestimonialFigure>
          </li>
        ))}
      </ul>
      {quotes.length > first && !all && (
        <Button
          variant="outline"
          className="w-full @2xl:hidden noscript:hidden"
          onClick={() => {
            setAll(true);
            // The button goes: the focus moves on to the first quote that wasn't there.
            requestAnimationFrame(() =>
              (list.current?.children[first] as HTMLElement | undefined)?.focus(),
            );
          }}
        >
          {labels.rest(quotes.length - first)}
        </Button>
      )}
    </Section>
  );
}
