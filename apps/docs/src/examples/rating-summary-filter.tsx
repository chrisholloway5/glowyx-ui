"use client";

import { RatingDisplay, RatingSummary, RatingSummaryBars, RatingSummaryScore } from "glowyx-ui";
import { useState } from "react";

const reviews = [
  { id: 1, stars: 5, title: "Keeps the rain out", author: "Marta" },
  { id: 2, stars: 5, title: "Worth the wait", author: "Jonas" },
  { id: 3, stars: 5, title: "My second one", author: "Aiko" },
  { id: 4, stars: 4, title: "Good, but the hood is large", author: "Sam" },
  { id: 5, stars: 4, title: "Warm for its weight", author: "Lena" },
  { id: 6, stars: 2, title: "The zip gave up", author: "Pavel" },
];
const distribution = { 5: 3, 4: 2, 3: 0, 2: 1, 1: 0 };

export default function RatingSummaryFilter() {
  const [stars, setStars] = useState<number | null>(null);
  const shown = reviews.filter((review) => stars === null || review.stars === stars);

  return (
    <div className="flex w-full max-w-lg flex-col gap-6">
      <RatingSummary layout="split" distribution={distribution}>
        <RatingSummaryScore />
        <RatingSummaryBars value={stars} onValueChange={setStars} />
      </RatingSummary>
      <div className="flex flex-col gap-3">
        <p role="status" className="text-muted-foreground text-sm">
          {shown.length} of {reviews.length} reviews
        </p>
        <ul className="divide-y divide-border">
          {shown.map(({ id, stars: given, title, author }) => (
            <li key={id} className="flex flex-wrap items-center gap-x-3 py-2.5 text-sm">
              <RatingDisplay value={given} size="sm" />
              <span className="font-medium">{title}</span>
              <span className="text-muted-foreground">{author}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
