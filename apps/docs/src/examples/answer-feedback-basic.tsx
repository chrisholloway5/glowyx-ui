"use client";

import {
  AnswerFeedback,
  Message,
  MessageActionCopy,
  MessageActionRating,
  MessageActions,
  MessageContent,
  MessageFooter,
} from "glowyx-ui";
import { useState } from "react";

const answer = "Soak the beans overnight. In the morning they have doubled, and they cook quickly.";

export default function AnswerFeedbackBasic() {
  const [rating, setRating] = useState<"up" | "down" | null>(null);

  async function send() {
    // Your own request goes here.
    await new Promise((resolve) => setTimeout(resolve, 900));
  }

  return (
    <Message from="assistant" className="w-full max-w-xl">
      <MessageContent>{answer}</MessageContent>
      <MessageFooter className="-ms-2">
        <MessageActions>
          <MessageActionCopy text={answer} />
          <MessageActionRating value={rating} onValueChange={setRating} />
        </MessageActions>
      </MessageFooter>
      <AnswerFeedback
        rating={rating}
        reasons={{ down: ["Not correct", "Not what I asked", "Too long", "Out of date"] }}
        disclosure="This chat is sent along."
        onSubmit={send}
      />
    </Message>
  );
}
