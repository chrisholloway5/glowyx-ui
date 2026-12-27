import {
  ReviewForm,
  ReviewFormAspect,
  ReviewFormPhotos,
  ReviewFormRating,
  type ReviewFormStatus,
  ReviewFormText,
} from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type reviewForm from "../content/items/review-form.ts";

type Look = CombinationOf<typeof reviewForm>;

const statuses: Record<Look["state"], ReviewFormStatus> = {
  empty: "idle",
  "stars given": "idle",
  sending: "sending",
  failed: "error",
  sent: "sent",
};

export default function ReviewFormVariant({ layout, size, state }: Look) {
  return (
    <ReviewForm
      className="w-80 max-w-full"
      layout={layout}
      size={size}
      status={statuses[state]}
      defaultValue={state === "empty" ? undefined : { rating: 4, text: "Warm and light." }}
      moderated
    >
      <ReviewFormRating />
      <ReviewFormAspect name="size" label="Size" low="Too small" high="Too large" />
      <ReviewFormText prompts={["How does it fit?"]} />
      <ReviewFormPhotos />
    </ReviewForm>
  );
}
