"use client";

import { cn } from "cn";
import {
  Button,
  buttonVariants,
  ChoiceChip,
  ChoiceChips,
  Lightbox,
  LightboxCaption,
  LightboxContent,
  LightboxTrigger,
  RatingDisplay,
  RatingSummary,
  type RatingSummaryAspect,
  RatingSummaryAspects,
  RatingSummaryBars,
  RatingSummaryScore,
  ReviewCard,
  ReviewCardBody,
  ReviewCardFacts,
  ReviewCardHeader,
  ReviewCardReply,
  ReviewCardVote,
  ReviewList,
  type SectionProps,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  ShopPicture,
  type ShopReview,
} from "glowyx-ui";
import { type ReactNode, useRef, useState } from "react";
import {
  distribution as ourDistribution,
  fit as ourFit,
  labels as ourLabels,
  locale as ourLocale,
  removed as ourRemoved,
  reviews as ourReviews,
  sameAs as ourSameAs,
  step as ourStep,
  topics as ourTopics,
  write as ourWrite,
  type ReviewTopic,
  text,
} from "./product-reviews-data";
import {
  everything,
  findReviews,
  isAbout,
  orders,
  type ReviewChoice,
  type ReviewOrder,
  valuesOf,
} from "./product-reviews-filter";

export interface ProductReviewsBrowseProps {
  /** The numbers in a column that stays beside the reviews, or in a band above cards. */
  look?: "beside" | "band" | undefined;
  /** How many gave each number of stars, also those who wrote nothing. */
  distribution?: Readonly<Record<1 | 2 | 3 | 4 | 5, number>> | undefined;
  /** Those with words. */
  reviews?: readonly ShopReview[] | undefined;
  /** Where the reviews are from and what is left out. */
  source?: ReactNode | undefined;
  /** How many were taken out. */
  removed?: number | undefined;
  fit?: RatingSummaryAspect | null | undefined;
  topics?: readonly ReviewTopic[] | undefined;
  /** The fact by which people find somebody like them, such as the size they bought. */
  sameAs?: string | null | undefined;
  write?: { label: string; href: string } | null | undefined;
  step?: number | undefined;
  /** Takes a vote for a review. Without it the reviews say how many found them helpful, and ask nobody. */
  onVote?: ((id: string, helpful: boolean) => Promise<unknown>) | undefined;
  locale?: string | undefined;
  labels?: Partial<typeof ourLabels> | undefined;
  headingLevel?: SectionProps["headingLevel"];
}

/** With large text what is chosen takes a second line, and isn't cut. */
const wraps = {
  trigger: "h-auto min-h-(--glowyx-control-sm,--spacing(8)) w-auto min-w-0 max-w-full py-1",
  value: "min-w-0 whitespace-normal text-start wrap-anywhere",
};

/** Fewer than this many make no spread that says anything. */
const FEW = 5;

/** The numbers, the pictures, and the reviews with what narrows them. */
export function ProductReviewsBrowse({
  look = "beside",
  distribution = ourDistribution,
  reviews = ourReviews,
  source = text.source,
  removed = ourRemoved,
  fit = ourFit,
  topics = ourTopics,
  sameAs = ourSameAs,
  write = ourWrite,
  step = ourStep,
  onVote,
  locale = ourLocale,
  labels: ownLabels,
  headingLevel = 2,
}: ProductReviewsBrowseProps) {
  const labels = { ...ourLabels, ...ownLabels };
  const [choice, setChoice] = useState<ReviewChoice>(everything);
  const [order, setOrder] = useState<ReviewOrder>("helpful");
  const [count, setCount] = useState(step);
  const status = useRef<HTMLParagraphElement>(null);

  const choose = (next: Partial<ReviewChoice>) => {
    setChoice({ ...choice, ...next });
    setCount(step);
  };

  const all = Object.values(distribution).reduce((sum, one) => sum + one, 0);
  const found = findReviews(reviews, choice, { topics, sameAs }, order);
  const shown = found.slice(0, count);
  const isNarrowed = Object.values(choice).some((one) => one !== null);
  const values = valuesOf(reviews, sameAs, locale);
  // Beside each topic stands what a press on it leaves of the stars and the size that are chosen. One
  // that comes to nothing by them stays, or the row would jump under the mouse.
  const used = topics
    .filter((topic) => reviews.some((one) => isAbout(one, topic)))
    .map(({ label }) => ({
      label,
      count: findReviews(reviews, { ...choice, topic: label }, { topics, sameAs }, order).length,
    }));

  // One row of pictures for all reviews, the most helpful first, and in large the review beside each.
  const photos = findReviews(reviews, everything, { topics, sameAs }, "helpful").flatMap((review) =>
    review.photos.map((photo) => ({ review, photo })),
  );
  const pictureOf = (index: number, className?: string) => {
    const { photo } = photos[index] ?? {};
    return photo && <ShopPicture picture={photo} alt="" loading="lazy" className={className} />;
  };
  const trigger = (index: number) => {
    const { review, photo } = photos[index] as (typeof photos)[number];
    return (
      <LightboxTrigger
        index={index}
        aria-label={labels.photo(review.author, photo.alt)}
        className="size-20 overflow-hidden rounded-lg bg-muted *:aspect-auto *:size-full @2xl:size-24"
      >
        {pictureOf(index)}
      </LightboxTrigger>
    );
  };

  const writing = write && (
    <a
      href={write.href}
      className={cn(
        buttonVariants({ variant: "outline" }),
        "h-auto min-h-10 min-w-0 max-w-full whitespace-normal wrap-anywhere py-1.5",
      )}
    >
      <span className="min-w-0">{write.label}</span>
    </a>
  );
  const origin = (source || removed > 0) && (
    <p className="m-0 max-w-prose text-pretty wrap-anywhere text-muted-foreground text-sm">
      {source}
      {removed > 0 && <> {labels.removed(removed)}</>}
    </p>
  );

  if (all === 0 && reviews.length === 0)
    return (
      <div className="grid grid-cols-1 justify-items-start gap-4">
        <p className="m-0 max-w-prose">{labels.noneYet}</p>
        {writing}
        {origin}
      </div>
    );

  const isBeside = look === "beside";
  return (
    <Lightbox
      label={labels.photos}
      items={photos.map(({ review, photo }) => ({
        // A drawing has no address of its own, and its link then leads to the review.
        src: photo.src ?? `#${review.id}`,
        alt: photo.alt ?? "",
      }))}
    >
      <div
        className={cn(
          "grid grid-cols-1 gap-x-16 gap-y-10",
          isBeside && "@4xl:grid-cols-[18rem_minmax(0,1fr)]",
        )}
      >
        <div
          className={cn(
            "grid min-w-0 grid-cols-1 content-start gap-6",
            isBeside
              ? "@4xl:sticky @4xl:top-[calc(var(--glowyx-sticky-top,var(--glowyx-inset-top,0px))+1.5rem)] @4xl:self-start"
              : "@2xl:grid-cols-2 @2xl:gap-x-16",
          )}
        >
          <RatingSummary
            distribution={distribution}
            locale={locale}
            labels={labels.summary}
            className="min-w-0"
          >
            <RatingSummaryScore />
            {all >= FEW && (
              <RatingSummaryBars
                value={choice.stars}
                onValueChange={(stars) => choose({ stars })}
              />
            )}
          </RatingSummary>
          <div className="grid min-w-0 grid-cols-1 content-start justify-items-start gap-6">
            {fit && all >= FEW && (
              <RatingSummary
                distribution={distribution}
                locale={locale}
                labels={labels.summary}
                className="w-full min-w-0"
              >
                <RatingSummaryAspects variant="scale" items={[fit]} />
              </RatingSummary>
            )}
            {writing}
            <div className="grid grid-cols-1 gap-2">
              {reviews.length < all && (
                <p className="m-0 text-sm">{labels.written(reviews.length, all)}</p>
              )}
              {origin}
            </div>
          </div>
        </div>

        <div className="min-w-0">
          {photos.length > 0 && (
            <ul aria-label={labels.photos} className="m-0 mb-8 flex list-none flex-wrap gap-3 p-0">
              {photos.map(({ review }, index) => (
                // biome-ignore lint/suspicious/noArrayIndexKey: a review's pictures have no name of their own
                <li key={`${review.id} ${index}`}>{trigger(index)}</li>
              ))}
            </ul>
          )}

          {reviews.length > 1 && (
            <div className="mb-6 grid grid-cols-1 gap-4">
              {used.length > 0 && (
                <ChoiceChips
                  aria-label={labels.topics}
                  size="sm"
                  clearable
                  className="noscript:hidden"
                  value={choice.topic}
                  onValueChange={(topic) => choose({ topic })}
                  locale={locale}
                >
                  {used.map(({ label, count }) => (
                    <ChoiceChip key={label} value={label} count={count}>
                      {label}
                    </ChoiceChip>
                  ))}
                </ChoiceChips>
              )}
              <div className="flex flex-wrap items-center gap-2 @2xl:gap-x-3">
                <p
                  ref={status}
                  role="status"
                  tabIndex={-1}
                  className="m-0 min-w-0 grow basis-full text-muted-foreground text-sm focus-visible:outline-hidden @2xl:basis-auto"
                >
                  {labels.shown(found.length)}
                </p>
                {sameAs && values.length > 1 && (
                  <Select
                    items={[
                      { value: "", label: labels.anySame(sameAs) },
                      ...values.map((value) => ({ value, label: labels.same(sameAs, value) })),
                    ]}
                    value={choice.same ?? ""}
                    onValueChange={(same) => choose({ same: same || null })}
                  >
                    <SelectTrigger
                      aria-label={sameAs}
                      size="sm"
                      className={cn(wraps.trigger, "noscript:hidden")}
                    >
                      <SelectValue className={wraps.value} />
                    </SelectTrigger>
                    <SelectContent align="end">
                      <SelectItem value="">{labels.anySame(sameAs)}</SelectItem>
                      {values.map((value) => (
                        <SelectItem key={value} value={value}>
                          {labels.same(sameAs, value)}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
                <Select
                  items={orders.map((value) => ({ value, label: labels.sorts[value] }))}
                  value={order}
                  onValueChange={(next) => next && setOrder(next)}
                >
                  <SelectTrigger
                    aria-label={labels.sort}
                    size="sm"
                    className={cn(wraps.trigger, "noscript:hidden")}
                  >
                    <SelectValue className={wraps.value} />
                  </SelectTrigger>
                  <SelectContent align="end">
                    {orders.map((value) => (
                      <SelectItem key={value} value={value}>
                        {labels.sorts[value]}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
          )}

          {found.length === 0 && isNarrowed ? (
            <div className="grid justify-items-start gap-4 border-border border-t py-10">
              <p className="m-0">{labels.noneFound}</p>
              <Button
                variant="outline"
                onClick={() => {
                  choose(everything);
                  // The button goes, and the number says what came of it.
                  status.current?.focus();
                }}
              >
                {labels.showAll}
              </Button>
            </div>
          ) : (
            <ReviewList
              label={labels.list}
              variant={isBeside ? "plain" : "card"}
              locale={locale}
              labels={labels.card}
              emptyLabel={labels.noneYet}
              onLoadMore={async () => setCount(count + step)}
              hasMore={shown.length < found.length}
              loaded={shown.length}
              total={found.length}
              loadMoreLabels={labels.more}
              className={cn(
                !isBeside &&
                  "@4xl:**:data-[slot=review-list-items]:grid @4xl:**:data-[slot=review-list-items]:grid-cols-2",
              )}
            >
              {shown.map((review) => {
                const { id, title, author, date, rating, lang, verified, helpful, reply } = review;
                const own = photos.flatMap((one, index) => (one.review === review ? [index] : []));
                return (
                  <ReviewCard
                    key={id}
                    id={id}
                    {...{ title, author, date, rating, lang, verified }}
                    headingLevel={Math.min(headingLevel + 1, 6) as 3}
                    className="scroll-mt-[max(1rem,6rem-var(--glowyx-kept-top,0px))]"
                  >
                    <ReviewCardHeader />
                    <ReviewCardBody>{review.text}</ReviewCardBody>
                    {own.length > 0 && (
                      <ul
                        aria-label={labels.photos}
                        className="m-0 flex list-none flex-wrap gap-2 p-0"
                      >
                        {own.map((index) => (
                          <li key={index}>{trigger(index)}</li>
                        ))}
                      </ul>
                    )}
                    <ReviewCardFacts facts={review.facts} />
                    {onVote ? (
                      <ReviewCardVote
                        helpful={helpful}
                        onVotedChange={(voted) => onVote(id, voted)}
                      />
                    ) : (
                      helpful > 0 && (
                        <p className="m-0 text-muted-foreground text-sm">
                          {labels.foundHelpful(helpful)}
                        </p>
                      )
                    )}
                    {reply && (
                      <ReviewCardReply author={reply.author} date={reply.date}>
                        {reply.text}
                      </ReviewCardReply>
                    )}
                  </ReviewCard>
                );
              })}
            </ReviewList>
          )}
        </div>
      </div>
      <LightboxContent
        caption="panel"
        actions={["zoom"]}
        labels={labels.viewer}
        renderItem={(_, { index }) =>
          photos[index]?.photo.src === undefined
            ? pictureOf(index, "aspect-square h-auto w-[min(40rem,90vw,60dvh)] rounded-lg")
            : undefined
        }
      >
        {(_, index) => {
          const { review } = photos[index] ?? {};
          return (
            review && (
              <LightboxCaption lang={review.lang}>
                <div className="grid gap-2">
                  <RatingDisplay
                    value={review.rating}
                    size="sm"
                    aria-label={labels.card.rating(String(review.rating))}
                  />
                  {review.title && <p className="m-0 font-medium">{review.title}</p>}
                  <p className="m-0 text-sm">{review.text}</p>
                  <p className="m-0 text-sm opacity-80">{review.author}</p>
                </div>
              </LightboxCaption>
            )
          );
        }}
      </LightboxContent>
    </Lightbox>
  );
}
