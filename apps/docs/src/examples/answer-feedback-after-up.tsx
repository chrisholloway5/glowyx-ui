"use client";

import { AnswerFeedback, MessageActionRating, MessageActions } from "glowyx-ui";
import { useState } from "react";

export default function AnswerFeedbackAfterUp() {
  const [rating, setRating] = useState<"up" | "down" | null>("up");

  return (
    <div className="flex w-full max-w-xl flex-col gap-2">
      <p>Your train leaves at 9:14 from platform 3, and you change once, in Lyon.</p>
      <MessageActions className="-ms-2">
        <MessageActionRating value={rating} onValueChange={setRating} />
      </MessageActions>
      <AnswerFeedback
        rating={rating}
        defaultOpen
        note={false}
        reasons={{
          up: ["Correct", "Easy to follow", "Just the right length"],
          down: ["Wrong time", "Wrong platform", "Too long"],
        }}
        onSubmit={(answer) => console.log(answer)}
      />
    </div>
  );
}
