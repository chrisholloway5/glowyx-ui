"use client";

import { FeedbackPrompt } from "glowyx-ui";
import { words } from "@/content/words";
import { isPretend, sendFeedback } from "@/lib/feedback";

/** Whether a sheet helped, and what was missing when it didn't. */
export function SheetFeedback({ sheet }: { sheet: string }) {
  return (
    <FeedbackPrompt
      size="sm"
      question={words.helpful}
      followUp={(value) =>
        value === "down" ? { question: words.missing, placeholder: words.missingHint } : null
      }
      thanks={isPretend ? "This is a sample, so nothing was sent." : words.thanks}
      onSubmit={({ value, comment }) => sendFeedback({ sheet, helped: value === "up", comment })}
    />
  );
}
