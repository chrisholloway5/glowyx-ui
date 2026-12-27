import type { ShopReview } from "glowyx-ui";
import type { ReviewTopic } from "./product-reviews-data";

export type ReviewOrder = "helpful" | "newest" | "lowest" | "highest";
export const orders: readonly ReviewOrder[] = ["helpful", "newest", "lowest", "highest"];

export interface ReviewChoice {
  /** A number of stars, or `null` for all. */
  stars: number | null;
  /** The label of a topic. */
  topic: string | null;
  /** The value of the fact that people compare themselves by. */
  same: string | null;
}

export const everything: ReviewChoice = { stars: null, topic: null, same: null };

const newer = (a: ShopReview, b: ShopReview) => b.date.localeCompare(a.date);

const compare: Record<ReviewOrder, (a: ShopReview, b: ShopReview) => number> = {
  helpful: (a, b) => b.helpful - a.helpful || newer(a, b),
  newest: newer,
  lowest: (a, b) => a.rating - b.rating || b.helpful - a.helpful || newer(a, b),
  highest: (a, b) => b.rating - a.rating || b.helpful - a.helpful || newer(a, b),
};

export const isAbout = ({ title = "", text }: ShopReview, { words }: ReviewTopic) => {
  const all = `${title} ${text}`.toLowerCase();
  return words.some((word) => all.includes(word.toLowerCase()));
};

const valueOfFact = ({ facts }: ShopReview, fact: string | null) =>
  facts.find(({ label }) => label === fact)?.value;

/** How far a size in letters is from M: S is one below it, and XXL, or 2XL, is three above. */
function stepsFromM(value: string): number | undefined {
  const [, times, xs = "", letter] = /^(?:(\d+)X|(X*))([SML])$/i.exec(value.trim()) ?? [];
  if (!letter) return undefined;
  const steps = 1 + (times ? Number(times) : xs.length);
  return { S: -steps, M: 0, L: steps }[letter.toUpperCase()];
}

/** The values of a fact, each once: sizes from the smallest on, then all others by number and name. */
export function valuesOf(
  reviews: readonly ShopReview[],
  fact: string | null,
  locale?: string,
): string[] {
  const { compare } = new Intl.Collator(locale, { numeric: true });
  return [...new Set(reviews.flatMap((review) => valueOfFact(review, fact) ?? []))].sort((a, b) => {
    const [one, other] = [stepsFromM(a), stepsFromM(b)];
    if (one !== undefined && other !== undefined) return one - other;
    return Number(one === undefined) - Number(other === undefined) || compare(a, b);
  });
}

export function findReviews(
  reviews: readonly ShopReview[],
  { stars, topic, same }: ReviewChoice,
  { topics, sameAs }: { topics: readonly ReviewTopic[]; sameAs: string | null },
  order: ReviewOrder,
): ShopReview[] {
  const about = topics.find(({ label }) => label === topic);
  return reviews
    .filter(
      (review) =>
        (stars === null || review.rating === stars) &&
        (!about || isAbout(review, about)) &&
        (same === null || valueOfFact(review, sameAs) === same),
    )
    .sort(compare[order]);
}
