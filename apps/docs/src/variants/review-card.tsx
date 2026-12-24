import { ReviewCard, ReviewCardBody, ReviewCardHeader, ReviewCardReply } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type card from "../content/items/review-card.ts";

const long =
  "It pours without a drop beside the cup, which I can't say of the one before it. The lid stays on when you tilt it. I have had it on the stove every morning since spring, and the base is still flat. The handle gets warm, not hot.";

export default function ReviewCardVariant({ variant, size, state }: CombinationOf<typeof card>) {
  const translated = state === "translated";
  return (
    <ReviewCard
      className="w-64"
      variant={variant}
      size={size}
      rating={4}
      title={state === "stars only" ? undefined : translated ? "Gießt sauber" : "Pours well"}
      lang={translated ? "de" : undefined}
      author="Mara K."
      date="2026-11-03"
      locale="en-GB"
    >
      <ReviewCardHeader />
      {state !== "stars only" && (
        <ReviewCardBody
          maxLines={3}
          defaultOpen={state === "open"}
          translation={translated ? "It pours well." : undefined}
          defaultTranslated={translated}
        >
          {state === "folded" || state === "open"
            ? long
            : translated
              ? "Gießt gut."
              : "It pours well."}
        </ReviewCardBody>
      )}
      {state === "with a reply" && (
        <ReviewCardReply author="Tin and Kettle">Good to hear!</ReviewCardReply>
      )}
    </ReviewCard>
  );
}
