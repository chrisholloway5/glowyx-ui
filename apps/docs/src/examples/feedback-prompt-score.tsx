"use client";

import { FeedbackPrompt } from "glowyx-ui";

export default function FeedbackPromptScore() {
  return (
    <FeedbackPrompt
      layout="card"
      scale="score"
      question="How likely are you to recommend our workshop to a friend?"
      followUp={(score) => ({
        question:
          Number(score) >= 9 ? "What did you like most?" : "What would have made it better?",
      })}
      className="w-full max-w-xl"
    />
  );
}
