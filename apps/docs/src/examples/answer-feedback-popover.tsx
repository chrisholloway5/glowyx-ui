"use client";

import { AnswerFeedback, MessageActionRating, MessageActions } from "glowyx-ui";
import { useState } from "react";

export default function AnswerFeedbackPopover() {
  const [rating, setRating] = useState<"up" | "down" | null>(null);

  return (
    <section
      aria-label="Help"
      className="flex w-72 flex-col gap-2 rounded-lg border border-border bg-card p-4 text-card-foreground text-sm"
    >
      <p>You can move a booking until noon on the day before. After that, please call us.</p>
      <MessageActions className="-ms-2">
        <MessageActionRating value={rating} onValueChange={setRating} />
      </MessageActions>
      <AnswerFeedback
        layout="popover"
        size="sm"
        rating={rating}
        reasons={["Not correct", "Hard to follow", "Something is missing"]}
        onSubmit={(answer) => console.log(answer)}
      />
      <p className="border-border border-t pt-3 text-muted-foreground">
        Is there anything else you would like to know?
      </p>
    </section>
  );
}
