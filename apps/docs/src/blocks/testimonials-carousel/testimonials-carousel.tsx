"use client";

import { cn } from "cn";
import {
  Carousel,
  CarouselNext,
  CarouselPrevious,
  CarouselSlide,
  CarouselViewport,
  Section,
  SectionDescription,
  SectionHeader,
  type SectionProps,
  SectionTitle,
  type Testimonial,
  TestimonialFigure,
  TestimonialPerson,
  TestimonialSource,
  TestimonialText,
} from "glowyx-ui";
import type { ReactNode } from "react";
import {
  labels as ourLabels,
  locale as ourLocale,
  quotes as ourQuotes,
  text,
} from "./testimonials-carousel-data";
import { QuotesCount, QuotesPeople } from "./testimonials-carousel-parts";

export interface TestimonialsCarouselProps extends Omit<SectionProps, "title" | "children"> {
  title?: ReactNode;
  description?: ReactNode;
  /** Four to eight, the strongest first. As many as are in view need no buttons, and have none. */
  quotes?: readonly Testimonial[];
  /** `cards` is a row to go along. `one` shows one quote in large type, and the portraits lead to the others. */
  look?: "cards" | "one";
  /** Called with the number of the quote that comes into view first, from 0. */
  onIndexChange?: (index: number) => void;
  locale?: string;
  labels?: Partial<typeof ourLabels>;
}

/** Quotes to go through one after another. Nothing moves until somebody moves it. */
export function TestimonialsCarousel({
  title = text.title,
  description = text.description,
  quotes = ourQuotes,
  look = "cards",
  onIndexChange,
  locale = ourLocale,
  labels: ownLabels,
  ...props
}: TestimonialsCarouselProps) {
  const labels = { ...ourLabels, ...ownLabels };
  const isOne = look === "one";
  /** The cut card at the edge says that there is more. Where there isn't, the cards take the room. */
  const inView = (many: number) => Math.min(many, quotes.length);
  // A title over no praise at all says more than nothing.
  if (quotes.length === 0) return null;

  return (
    <Section {...props}>
      <Carousel
        label={labels.quotes}
        controls="below"
        transition={isOne ? "fade" : "slide"}
        perView={{ base: inView(1.14), sm: inView(1.5), lg: inView(2.5) }}
        respondTo="container"
        gap={{ base: 3, sm: 5 }}
        {...(onIndexChange && { onIndexChange })}
        labels={{
          carousel: labels.carousel,
          slide: labels.slide,
          slides: labels.slides,
          previous: labels.previous,
          next: labels.next,
          position: labels.count,
        }}
        className="gap-y-5 @2xl:gap-y-6"
      >
        <SectionHeader className="mb-0 @2xl:col-[1/3]!">
          <SectionTitle>{title}</SectionTitle>
          {description && <SectionDescription>{description}</SectionDescription>}
        </SectionHeader>
        {/* Below the cards on a phone, where a thumb reaches them, and else at the end of the title's line. */}
        <CarouselPrevious className="self-end noscript:hidden @2xl:row-1" />
        <CarouselNext className="self-end noscript:hidden @2xl:row-1" />
        <CarouselViewport>
          {quotes.map((quote) => (
            <CarouselSlide
              key={quote.id}
              className={cn(
                // Without scripts all of them are there, one below the other.
                isOne &&
                  "noscript:visible! noscript:opacity-100! noscript:not-first:pt-8 noscript:[grid-area:auto]!",
                quotes.length === 1 && "max-w-3xl",
              )}
            >
              <TestimonialFigure
                quote={quote}
                surface={isOne ? "plain" : "card"}
                size={isOne ? "lg" : "md"}
                locale={locale}
                labels={labels}
                className={cn("h-full", isOne && "max-w-4xl")}
              >
                <TestimonialText
                  className={cn(isOne && "text-xl/snug tracking-tight @2xl:text-3xl/snug")}
                />
                <TestimonialPerson
                  picture={isOne && quotes.length > 1 ? "none" : "start"}
                  // Beside the portrait there is no room for a name in large letters on a phone.
                  className="@max-3xs/section:flex-col @max-3xs/section:*:self-start"
                >
                  <TestimonialSource />
                </TestimonialPerson>
              </TestimonialFigure>
            </CarouselSlide>
          ))}
        </CarouselViewport>
        {isOne ? (
          <QuotesPeople quotes={quotes} labels={labels} />
        ) : (
          <QuotesCount
            label={labels.count}
            className="col-1! row-(--glowyx-carousel-bar) self-center noscript:hidden"
          />
        )}
      </Carousel>
    </Section>
  );
}
