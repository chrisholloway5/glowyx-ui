"use client";

import { AnswerFeedback, type AnswerFeedbackProps } from "glowyx-ui";

/** Asks what is wrong with an answer. It comes along when the first one is marked as wrong. */
export function Feedback(props: AnswerFeedbackProps) {
  return <AnswerFeedback {...props} defaultOpen />;
}
