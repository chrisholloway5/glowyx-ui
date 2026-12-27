"use client";

import {
  Message,
  MessageActionCopy,
  MessageActionRating,
  MessageActionRetry,
  MessageActions,
  MessageContent,
  MessageFooter,
} from "glowyx-ui";
import { useState } from "react";

const answers = [
  "Soak the beans overnight. In the morning they have doubled, and they cook in under an hour.",
  "Salt them only at the end. Salted too early, the skins stay tough and the beans take twice as long.",
];

export default function MessageActionsBasic() {
  const [count, setCount] = useState(1);
  const answer = answers[(count - 1) % answers.length] ?? "";

  async function answerAgain() {
    // Your own request goes here.
    await new Promise((resolve) => setTimeout(resolve, 900));
    setCount(count + 1);
  }

  return (
    <div className="w-full max-w-xl">
      <Message from="user">
        <MessageContent>How do I cook dried beans?</MessageContent>
      </Message>
      <Message from="assistant">
        <MessageContent>{answer}</MessageContent>
        <MessageFooter className="-ms-2">
          <MessageActions>
            <MessageActionCopy text={answer} />
            <MessageActionRetry onRetry={answerAgain} />
            <MessageActionRating key={count} />
          </MessageActions>
        </MessageFooter>
      </Message>
    </div>
  );
}
