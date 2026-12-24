"use client";

import { FeedbackPrompt } from "glowyx-ui";

export default function FeedbackPromptFloating() {
  return (
    <div className="relative h-96 w-full max-w-2xl overflow-hidden rounded-lg border border-border bg-background p-6">
      <h3 className="font-semibold text-lg">Your order is on its way</h3>
      <p className="mt-2 max-w-prose text-muted-foreground text-sm">
        We packed the bread flour, the proving basket and the scraper this morning. They should be
        with you on Friday.
      </p>
      <FeedbackPrompt
        layout="floating"
        // In this box. Leave it out, and it stands in the corner of the window.
        strategy="absolute"
        delay={2}
        scale="faces"
        question="How was ordering with us?"
        followUp={(value) => (Number(value) <= 3 ? { question: "What went wrong?" } : null)}
      />
    </div>
  );
}
