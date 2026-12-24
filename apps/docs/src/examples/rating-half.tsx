"use client";

import { Rating } from "glowyx-ui";
import { Heart } from "lucide-react";

export default function RatingHalf() {
  return (
    <div className="flex flex-col gap-4">
      <Rating aria-label="Your rating of the film" step={0.5} defaultValue={3.5} size="lg" />
      <Rating
        aria-label="How much you love it"
        step={0.5}
        defaultValue={2.5}
        size="lg"
        tone="primary"
        icon={<Heart />}
        labels={(hearts) => (hearts === 0 ? "No hearts" : `${hearts} of 5 hearts`)}
      />
    </div>
  );
}
