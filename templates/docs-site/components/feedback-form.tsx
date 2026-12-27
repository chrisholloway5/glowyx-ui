"use client";

import { FeedbackPrompt } from "glowyx-ui";
import type { SheetFeedbackProps } from "@/components/sheet-feedback";
import { words } from "@/content/words";
import { isPretend, sendFeedback } from "@/lib/feedback";

/** The question itself, and a field for what was missing when a sheet didn't help. */
export default function FeedbackForm({ sheet }: SheetFeedbackProps) {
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
