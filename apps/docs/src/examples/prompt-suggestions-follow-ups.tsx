"use client";

import { Message, MessageContent, PromptSuggestion, PromptSuggestions } from "glowyx-ui";
import { useState } from "react";

const questions = [
  "Can I freeze it?",
  "What goes with it?",
  "Make it vegan",
  "How do I keep the leeks from burning?",
];

export default function PromptSuggestionsFollowUps() {
  const [asked, setAsked] = useState("");
  return (
    <div className="w-full max-w-xl space-y-4">
      <Message from="assistant">
        <MessageContent>
          Leek and potato soup takes 35 minutes. Soften three leeks in butter, add four potatoes and
          a litre of stock, and simmer until the potatoes fall apart.
        </MessageContent>
      </Message>
      <PromptSuggestions label="Ask next" onSuggestionClick={setAsked}>
        {questions.map((question) => (
          <PromptSuggestion key={question} value={question} />
        ))}
      </PromptSuggestions>
      <p role="status" className="min-h-5 text-muted-foreground text-sm">
        {asked && `Sent: ${asked}`}
      </p>
    </div>
  );
}
