"use client";

import {
  ReviewForm,
  ReviewFormAspect,
  ReviewFormPhotos,
  ReviewFormRating,
  ReviewFormText,
} from "glowyx-ui";

export default function ReviewFormSteps() {
  return (
    <ReviewForm
      className="max-w-sm"
      layout="steps"
      product={{ name: "Running shoes" }}
      onSubmit={async () => {
        // Stands for your server.
        await new Promise((resolve) => setTimeout(resolve, 900));
      }}
    >
      <ReviewFormRating label="How do you like them?" />
      <ReviewFormAspect name="width" label="How wide are they?" low="Narrow" high="Wide" />
      <ReviewFormText label="What should others know?" />
      <ReviewFormPhotos label="Do you have a picture?" />
    </ReviewForm>
  );
}
