import { AnswerFeedback } from "glowyx-ui";
import { useEffect, useRef } from "react";
import type { CombinationOf } from "../content/item.ts";
import type item from "../content/items/answer-feedback.ts";

export default function AnswerFeedbackVariant({ rating, size, state }: CombinationOf<typeof item>) {
  const box = useRef<HTMLDivElement>(null);

  // Only what was sent can be under way, arrive or fail.
  useEffect(() => {
    if (state === "default") return;
    let timer = setTimeout(() => {
      box.current?.querySelector<HTMLElement>("[role=checkbox]")?.click();
      timer = setTimeout(
        () => box.current?.querySelector<HTMLElement>("[type=submit]")?.click(),
        50,
      );
    });
    return () => clearTimeout(timer);
  }, [state]);

  return (
    <div ref={box} data-state={state} className="w-80 max-w-full">
      <AnswerFeedback
        rating={rating}
        size={size}
        // Held open: by itself it goes after the thanks.
        open
        reasons={
          rating === "down"
            ? ["Not correct", "Too long", "Out of date"]
            : ["Correct", "Easy to follow"]
        }
        disclosure="This chat is sent along."
        onSubmit={() => {
          if (state === "sending") return new Promise(() => {});
          if (state === "error") return Promise.resolve({ ok: false });
        }}
      />
    </div>
  );
}
