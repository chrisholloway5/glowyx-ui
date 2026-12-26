"use client";

import { type FeedbackAnswer, FeedbackPrompt } from "glowyx-ui";
import type { labels as ourLabels } from "./article-end-data";

/** It runs with the first press, and again with the same `id` when somebody writes or thinks again. */
const send: (answer: FeedbackAnswer & { article: string }) => Promise<void> = async () => {
  // Yours: take the `answer`, and
  // await fetch("/api/feedback", { method: "POST", body: JSON.stringify(answer) });
};

export interface ArticleEndQuestionProps {
  article: string;
  /** Handed in and not imported: the file they stand in has pictures, and this one runs in the browser. */
  labels: typeof ourLabels;
}

/** The question. Once somebody has answered, this browser doesn't ask again below the same piece. */
export function ArticleEndQuestion({ article, labels }: ArticleEndQuestionProps) {
  return (
    <FeedbackPrompt
      question={labels.question}
      rememberAs={`useful-${article}`}
      days={365}
      onSubmit={(answer) => send({ ...answer, article })}
      followUp={(value) =>
        value === "down" ? { question: labels.missing, placeholder: labels.reader } : null
      }
      thanks={labels.thanks}
      labels={{
        up: labels.yes,
        down: labels.no,
        send: labels.send,
        failed: labels.failed,
        retry: labels.retry,
      }}
    />
  );
}
