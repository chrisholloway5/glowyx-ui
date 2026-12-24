"use client";

import {
  NativeSelect,
  NativeSelectOption,
  ReviewCard,
  ReviewCardBody,
  ReviewCardHeader,
  ReviewCardVote,
  ReviewList,
} from "glowyx-ui";
import { useState } from "react";

const reviews = [
  {
    id: 1,
    rating: 5,
    title: "Three winters and still sharp",
    author: "Tomás Rey",
    date: "2026-11-12",
    helpful: 8,
    text: "I cut bread, squash and the odd bone with it. A few strokes on the stone once a month are enough. The handle has gone darker where the hand lies, which I like.",
  },
  {
    id: 2,
    rating: 4,
    title: undefined,
    author: "Ingrid Lund",
    date: "2026-10-30",
    helpful: 0,
    text: "Good weight. Dry it at once, or it gets spots.",
  },
  {
    id: 3,
    rating: 5,
    title: undefined,
    author: "Sam O.",
    date: "2026-10-02",
    helpful: 1,
    text: "",
  },
  {
    id: 4,
    rating: 2,
    title: "Not for the left hand",
    author: "Priya Nair",
    date: "2026-08-14",
    helpful: 23,
    text: "The edge is ground on one side only. In the left hand every slice runs away from you. It should say so on the page.",
  },
  {
    id: 5,
    rating: 4,
    title: "Fine, but the box is not",
    author: "Leon Fischer",
    date: "2026-07-05",
    helpful: 3,
    text: "The knife is what I hoped for. The box came open, so I can't give it away as it is.",
  },
];

const orders = {
  newest: (a: (typeof reviews)[number], b: (typeof reviews)[number]) => (a.date < b.date ? 1 : -1),
  helpful: (a: (typeof reviews)[number], b: (typeof reviews)[number]) => b.helpful - a.helpful,
  lowest: (a: (typeof reviews)[number], b: (typeof reviews)[number]) => a.rating - b.rating,
};

export default function ReviewCardList() {
  const [order, setOrder] = useState<keyof typeof orders>("newest");
  const [shown, setShown] = useState(3);
  return (
    <ReviewList
      className="w-full max-w-lg"
      size="sm"
      onLoadMore={async () => {
        await new Promise((done) => setTimeout(done, 600));
        setShown((count) => count + 2);
      }}
      hasMore={shown < reviews.length}
      loaded={Math.min(shown, reviews.length)}
      total={reviews.length}
      controls={
        <NativeSelect
          aria-label="Sort the reviews"
          size="sm"
          className="self-start"
          value={order}
          onValueChange={(value) => setOrder(value as keyof typeof orders)}
        >
          <NativeSelectOption value="newest">Newest first</NativeSelectOption>
          <NativeSelectOption value="helpful">Most helpful first</NativeSelectOption>
          <NativeSelectOption value="lowest">Lowest rating first</NativeSelectOption>
        </NativeSelect>
      }
    >
      {reviews
        .slice()
        .sort(orders[order])
        .slice(0, shown)
        .map(({ id, text, helpful, ...review }) => (
          <ReviewCard key={id} {...review} verified>
            <ReviewCardHeader />
            <ReviewCardBody maxLines={3}>{text}</ReviewCardBody>
            <ReviewCardVote helpful={helpful} />
          </ReviewCard>
        ))}
    </ReviewList>
  );
}
