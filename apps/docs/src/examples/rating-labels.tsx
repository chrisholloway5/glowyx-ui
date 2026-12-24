"use client";

import { Rating } from "glowyx-ui";
import { useState } from "react";

const words = ["Not rated yet", "Poor", "Fair", "Good", "Very good", "Excellent"];

export default function RatingLabels() {
  const [rating, setRating] = useState(3);

  return (
    <div className="flex flex-wrap items-center gap-3">
      <Rating
        aria-label="Your stay"
        value={rating}
        onValueChange={setRating}
        labels={(value) => words[value] ?? ""}
      />
      <span className="min-w-24 text-muted-foreground text-sm">{words[rating]}</span>
    </div>
  );
}
