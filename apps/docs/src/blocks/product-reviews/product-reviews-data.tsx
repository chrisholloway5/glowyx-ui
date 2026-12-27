import {
  type RatingSummaryAspect,
  type ShopReview,
  sampleProducts,
  sampleReviews,
} from "glowyx-ui";

/** Something that many write about. A review belongs to it when one of the words is in it. */
export interface ReviewTopic {
  label: string;
  words: readonly string[];
}

const [coat] = sampleProducts;

/** What people read, by the names of the props. */
export const text = {
  title: "What buyers say",
  /** Where the reviews are from, and what is left out. In the EU a shop has to say it. */
  source:
    "Only people who bought the coat here can write, once it has reached them. We leave out insults and names of other people, and nothing else.",
};

/** How many gave each number of stars, also those who wrote nothing. */
export const distribution: Readonly<Record<1 | 2 | 3 | 4 | 5, number>> = coat?.distribution ?? {
  ...{ 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 },
};

/** Those with words. Yours come from your shop system. */
export const reviews: readonly ShopReview[] = sampleReviews.filter(
  ({ productId }) => productId === coat?.id,
);

/** How many were taken out. At 0 nothing is said of it. */
export const removed = 1;

/** How it turned out for them, from -1 to 1. `null` leaves it out. */
export const fit: RatingSummaryAspect | null = {
  label: "Fit",
  value: 0.3,
  low: "Small",
  middle: "As expected",
  high: "Roomy",
};

/** What people can narrow the reviews to by a press, in words of each language that they are in. */
export const topics: readonly ReviewTopic[] = [
  { label: "Rain", words: ["rain", "wet", "dicht"] },
  { label: "Sleeves", words: ["sleeve", "cuff", "ärmel"] },
  { label: "Colour", words: ["colour", "farbe"] },
  { label: "Buttons", words: ["button", "knopf"] },
];

/** The fact by which people find somebody like them. `null` leaves the choice out. */
export const sameAs: string | null = "Size bought";

/** Where people write one. `null` leaves the link out. */
export const write: { label: string; href: string } | null = {
  label: "Write a review",
  href: "/account/orders",
};

/** How many show at first and come with each press. */
export const step = 4;

export const locale = "en-IE";

const inAll = (count: number) => (count === 1 ? "1 review" : `${count} reviews`);

export const labels = {
  /** Said and shown once something is chosen. */
  shown: inAll,
  written: (written: number, all: number) => `${written} of ${all} also wrote something.`,
  removed: (count: number) => `So far we have taken out ${inAll(count)}.`,
  noneYet: "Nobody has written yet. Yours would be the first.",
  noneFound: "Nobody wrote about that.",
  showAll: "Show all reviews",
  list: "Reviews",
  topics: "What it is about",
  /** Before the choice of a size: "Size bought: all". */
  anySame: (fact: string) => `${fact}: all`,
  same: (fact: string, value: string) => `${fact}: ${value}`,
  sort: "Order",
  sorts: {
    helpful: "Most helpful first",
    newest: "Newest first",
    lowest: "Lowest stars first",
    highest: "Highest stars first",
  },
  /** Below a review, where nobody can vote. */
  foundHelpful: (count: number) =>
    count === 1 ? "1 person found this helpful" : `${count} people found this helpful`,
  photos: "Pictures from buyers",
  photo: (author: string, alt: string) => `Picture by ${author}: ${alt}`,
  summary: {
    score: (average: string, max: string) => `${average} out of ${max}`,
    count: (count: number, written: string) => (count === 1 ? "1 rating" : `${written} ratings`),
    none: "No ratings yet",
    filter: "Show only those with",
    bar: (
      score: number,
      count: number,
      { count: written, share }: { count: string; share: string },
    ) =>
      `${score === 1 ? "1 star" : `${score} stars`}, ${share}, ${count === 1 ? "1 rating" : `${written} ratings`}`,
    scale: (value: number, { low, middle, high }: { low: string; middle: string; high: string }) =>
      Math.abs(value) < 0.2 ? middle : value < 0 ? low : high,
  },
  card: {
    rating: (rating: string) => `${rating} out of 5 stars`,
    verified: "Bought here",
    anonymous: "Somebody",
    review: (author: string) => `Review by ${author}`,
    readMore: "Read on",
    readLess: "Read less",
    helpful: "Helpful",
    votes: (count: number) =>
      count === 1 ? "1 person found this helpful" : `${count} people found this helpful`,
    reply: (author: string | undefined) => (author ? `${author} answers` : "Answer"),
    failed: "That didn't work. Try again.",
  },
  more: {
    load: "Show more",
    loading: "One moment",
    retry: "Try again",
    error: "That didn't work.",
    count: (loaded: number, total: number | undefined) =>
      total === undefined ? inAll(loaded) : `${loaded} of ${total}`,
    added: (added: number, loaded: number | undefined, total: number | undefined) =>
      `${added} more, ${loaded ?? added} of ${total ?? loaded ?? added}`,
    end: null,
  },
  /** The pictures in large, with the review beside them. */
  viewer: {
    close: "Close",
    previous: "Picture before",
    next: "Next picture",
    zoomIn: "Larger",
    zoomOut: "Smaller",
    loading: "One moment",
    error: "This picture can't be shown.",
    caption: "The review",
    count: (position: number, count: number) => `${position} of ${count}`,
    announcement: (position: number, count: number, alt: string) =>
      `Picture ${position} of ${count}: ${alt}`,
  },
};
