"use client";

import { Message, MessageContent, PromptQuote } from "glowyx-ui";
import { useRef } from "react";

export default function AskSelectionSentQuote() {
  const passage = useRef<HTMLParagraphElement>(null);

  return (
    <div className="w-full max-w-xl">
      <Message from="assistant">
        <MessageContent className="space-y-3">
          <p>The boat to the island leaves at 9:30 and at 14:00, and it takes 40 minutes.</p>
          <p ref={passage} tabIndex={-1} className="rounded-sm outline-offset-4">
            Bicycles travel free of charge on weekdays, as long as there is room at the back.
          </p>
        </MessageContent>
      </Message>
      <Message from="user">
        <PromptQuote
          size="sm"
          from="Assistant"
          text="Bicycles travel free of charge on weekdays, as long as there is room at the back."
          onJump={() => {
            passage.current?.scrollIntoView({ block: "center" });
            passage.current?.focus({ preventScroll: true });
          }}
          className="ms-auto mb-2 w-fit max-w-[80%]"
        />
        <MessageContent>And on a Sunday?</MessageContent>
      </Message>
      <Message from="assistant">
        <MessageContent>
          On Sundays and public holidays a bicycle costs 4 euros each way. You pay on board, in cash
          or by card.
        </MessageContent>
      </Message>
    </div>
  );
}
