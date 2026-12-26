"use client";

import {
  ReviewForm,
  ReviewFormAspect,
  ReviewFormPhotos,
  ReviewFormRating,
  ReviewFormSubmit,
  ReviewFormText,
} from "glowyx-ui";

export default function ReviewFormFit() {
  return (
    <ReviewForm
      className="max-w-md"
      product={{ name: "Rain coat, dark green" }}
      defaultValue={{ rating: 4, aspects: { size: 3 } }}
      onSubmit={async () => {
        // Stands for your server.
        await new Promise((resolve) => setTimeout(resolve, 900));
      }}
    >
      <ReviewFormRating />
      <ReviewFormAspect name="size" label="Size" low="Too small" high="Too large" />
      <ReviewFormAspect name="warmth" label="Warmth" low="Cold" high="Warm" />
      <ReviewFormText
        minLength={20}
        prompts={["How does it fit?", "Does it keep the rain out?", "What do you wear it for?"]}
      />
      <ReviewFormPhotos max={3} />
      <ReviewFormSubmit note="Your first name and your country are shown beside it." />
    </ReviewForm>
  );
}
