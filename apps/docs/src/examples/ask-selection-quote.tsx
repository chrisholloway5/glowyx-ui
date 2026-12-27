"use client";

import {
  AskSelection,
  Message,
  MessageContent,
  PromptInput,
  PromptInputHeader,
  PromptInputSubmit,
  PromptInputTextarea,
  PromptInputToolbar,
  PromptQuote,
} from "glowyx-ui";
import { QuoteIcon } from "lucide-react";
import { useRef, useState } from "react";

export default function AskSelectionQuote() {
  const [quote, setQuote] = useState("");
  const textarea = useRef<HTMLTextAreaElement>(null);

  return (
    <div className="flex w-full max-w-xl flex-col gap-6">
      <AskSelection
        actions={[{ value: "quote", label: "Quote", icon: <QuoteIcon /> }]}
        onAction={(_, { text }) => {
          setQuote(text);
          textarea.current?.focus();
        }}
      >
        <Message from="user" messageId="1">
          <MessageContent>Why is my bread so dense?</MessageContent>
        </Message>
        <Message from="assistant" messageId="2">
          <MessageContent className="space-y-3">
            <p>
              Most often the dough hasn't risen for long enough. At 20 °C it needs four to five
              hours until it has grown by half, and one that comes from the fridge an hour more.
            </p>
            <p>
              So look at the dough and not at the clock: press a finger into it. If the dent fills
              slowly, it is ready.
            </p>
          </MessageContent>
        </Message>
      </AskSelection>
      <PromptInput onSubmit={() => setQuote("")}>
        {quote && (
          <PromptInputHeader>
            <PromptQuote text={quote} from="Assistant" onRemove={() => setQuote("")} />
          </PromptInputHeader>
        )}
        <PromptInputTextarea ref={textarea} placeholder="Mark words above to quote them" />
        <PromptInputToolbar>
          <PromptInputSubmit />
        </PromptInputToolbar>
      </PromptInput>
    </div>
  );
}
