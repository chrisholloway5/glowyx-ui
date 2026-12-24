import { FeedbackPrompt } from "glowyx-ui";
import { useEffect, useRef } from "react";
import type { CombinationOf } from "../content/item.ts";
import type feedbackPrompt from "../content/items/feedback-prompt.ts";

const answers = { thumbs: "down", faces: 2, score: 4 } as const;

const why = () => ({ question: "What was missing?", tags: ["An example", "A picture"] });

export default function FeedbackPromptVariant({
  scale,
  layout,
  size,
  state,
}: CombinationOf<typeof feedbackPrompt>) {
  const box = useRef<HTMLDivElement>(null);

  // Only an answer that was given can arrive or fail.
  useEffect(() => {
    if (state === "asking" || state === "follow-up") return;
    const timer = setTimeout(() => {
      box.current?.querySelector<HTMLElement>("[role=radio]")?.click();
      if (state !== "sent") return;
      setTimeout(() => box.current?.querySelector<HTMLElement>("[data-slot=button]")?.click(), 50);
    });
    return () => clearTimeout(timer);
  }, [state]);

  const prompt = (
    <FeedbackPrompt
      ref={box}
      // Until the answer has been given, this is all that tells it from the one that only asks.
      data-state={state}
      defaultValue={state === "follow-up" ? answers[scale] : null}
      followUp={state === "follow-up" || state === "sent" ? why : undefined}
      onSubmit={() => (state === "error" ? Promise.reject(new Error("offline")) : undefined)}
      // Held open: by itself it goes after the thanks.
      open
      strategy="absolute"
      className={
        layout === "floating"
          ? undefined
          : scale === "score"
            ? "w-md max-w-full"
            : "w-80 max-w-full"
      }
      {...{ scale, layout, size }}
    />
  );
  if (layout !== "floating") return prompt;
  return (
    <div className="relative h-112 w-80 max-w-full rounded-lg border border-border border-dashed">
      {prompt}
    </div>
  );
}
