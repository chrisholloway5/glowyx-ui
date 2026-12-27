"use client";

import { cn } from "cn";
import { Button, type FeedbackAnswer, FeedbackPrompt, useRemembered } from "glowyx-ui";
import { useEffect, useRef, useState } from "react";
import type { labels as ourLabels } from "./site-footer-docs-data";

/** It runs with the first press, and again with the same `id` when somebody writes or thinks again. */
const send: (answer: FeedbackAnswer & { page: string }) => Promise<void> = async () => {
  // Yours: take the `answer`, and
  // await fetch("/api/feedback", { method: "POST", body: JSON.stringify(answer) });
};

interface Said {
  id: string;
  hasHelped: boolean;
}

const asSaid = (raw: unknown): Said | undefined => {
  const { id, hasHelped } = (raw ?? {}) as Partial<Said>;
  return typeof id === "string" && typeof hasHelped === "boolean" ? { id, hasHelped } : undefined;
};

export interface FooterDocsQuestionProps {
  /** The address of the page, under which the answer is kept. Without it, the one the browser shows. */
  page: string | undefined;
  labels: typeof ourLabels;
}

/** Whether a page helped. A later visit says what the answer was, and lets people change it. */
export function FooterDocsQuestion({ page: ownPage, labels }: FooterDocsQuestionProps) {
  const page = ownPage ?? (typeof window === "undefined" ? "" : window.location.pathname);
  const { value, setValue, known } = useRemembered<Said | null>(`helped:${page}`, {
    defaultValue: null,
    parse: asSaid,
  });
  const box = useRef<HTMLDivElement>(null);
  /** What was kept before this visit. The answer of this one mustn't take the thanks away. */
  const [before, setBefore] = useState<Said | null>();
  const [isChanging, setIsChanging] = useState(false);
  if (known && before === undefined) setBefore(value);

  // The button that was pressed is gone.
  useEffect(() => {
    if (isChanging)
      box.current?.querySelector<HTMLElement>("[role=radio][aria-checked=true]")?.focus();
  }, [isChanging]);

  return (
    // It is as high before it is known as after, so nothing below it moves.
    <div ref={box} className={cn("flex min-h-10 min-w-0 items-center", !known && "invisible")}>
      {before && !isChanging ? (
        <p className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1">
          <span className="min-w-0 wrap-anywhere">
            {before.hasHelped ? labels.saidYes : labels.saidNo}
          </span>
          <Button
            variant="link"
            size="sm"
            className="h-auto min-h-8 min-w-0 max-w-full whitespace-normal px-0 text-start pointer-coarse:min-h-10"
            onClick={() => setIsChanging(true)}
          >
            {labels.change}
          </Button>
        </p>
      ) : (
        <FeedbackPrompt
          className="grow"
          question={labels.question}
          defaultValue={before ? (before.hasHelped ? "up" : "down") : null}
          onSubmit={async (answer) => {
            const id = before?.id ?? answer.id;
            await send({ ...answer, id, page });
            setValue({ id, hasHelped: answer.value === "up" });
          }}
          followUp={(answer) =>
            answer === "down" ? { question: labels.missing, placeholder: labels.reader } : null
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
      )}
    </div>
  );
}
