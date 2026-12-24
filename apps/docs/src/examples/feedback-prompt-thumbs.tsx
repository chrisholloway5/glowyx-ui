"use client";

import { FeedbackPrompt } from "glowyx-ui";

export default function FeedbackPromptThumbs() {
  return (
    <FeedbackPrompt
      question="Did this page answer your question?"
      followUp={(value) =>
        value === "down"
          ? {
              question: "What was missing?",
              tags: ["An example", "It's out of date", "Hard to follow"],
            }
          : null
      }
      className="w-full max-w-xl border-border border-t pt-6"
    />
  );
}
