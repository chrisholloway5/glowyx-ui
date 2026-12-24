"use client";

import { FeedbackPrompt } from "glowyx-ui";

export default function FeedbackPromptFaces() {
  return (
    <FeedbackPrompt
      layout="card"
      scale="faces"
      question="How was the chat with our support?"
      followUp={(value) =>
        Number(value) <= 3
          ? {
              question: "What should we do better?",
              tags: ["Answer faster", "Know more", "Solve it at once"],
            }
          : { question: "What did you like?" }
      }
      thanks="Thank you. The team reads every answer."
      className="w-full max-w-sm"
    />
  );
}
