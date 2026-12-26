"use client";

import { ReviewForm, ReviewFormRating, ReviewFormSubmit, ReviewFormText } from "glowyx-ui";

/** Choose stars, write a word, and load the page again. */
export default function ReviewFormDraft() {
  return (
    <ReviewForm
      className="max-w-md"
      product={{ name: "Desk lamp" }}
      draftKey="example-desk-lamp"
      thanks="Your draft is gone from this browser."
      onSubmit={async () => {
        // Stands for your server.
        await new Promise((resolve) => setTimeout(resolve, 900));
      }}
    >
      <ReviewFormRating />
      <ReviewFormText withTitle />
      <ReviewFormSubmit />
    </ReviewForm>
  );
}
