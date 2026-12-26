"use client";

import { type FeedbackAnswer, FeedbackPrompt } from "glowyx-ui";
import { labels as ourLabels } from "./article-end-data";

/** It runs with the first press, and again with the same `id` when somebody writes or thinks again. */
async function send(_answer: FeedbackAnswer & { article: string }) {
  // Yours: await fetch("/api/feedback", { method: "POST", body: JSON.stringify(_answer) });
}

export interface ArticleEndQuestionProps {
  article: string;
  labels: Partial<typeof ourLabels> | undefined;
}

/** The question. Once somebody has answered, this browser doesn't ask again below the same piece. */
export function ArticleEndQuestion({ article, labels: ownLabels }: ArticleEndQuestionProps) {
  const labels = { ...ourLabels, ...ownLabels };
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
