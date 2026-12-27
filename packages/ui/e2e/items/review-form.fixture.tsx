import {
  ReviewForm,
  ReviewFormAspect,
  ReviewFormPhotos,
  ReviewFormRating,
  ReviewFormText,
} from "glowyx-ui";
import { useState } from "react";

const arrive = async () => {};

export const Coat = () => (
  <div style={{ padding: 16 }}>
    <ReviewForm product={{ name: "Rain coat" }} draftKey="coat" onSubmit={arrive}>
      <ReviewFormRating />
      <ReviewFormAspect name="size" label="Size" low="Much too small" high="Much too large" />
      <ReviewFormText prompts={["How does it fit?", "Does it keep the rain out of the sleeves?"]} />
      <ReviewFormPhotos max={3} />
    </ReviewForm>
    <div style={{ height: 2000 }}>What others say</div>
  </div>
);

export const Steps = () => {
  const [sent, setSent] = useState("");
  return (
    <div style={{ padding: 16 }}>
      <ReviewForm
        layout="steps"
        onSubmit={async (review) => setSent(JSON.stringify(review))}
        thanks={<output>{sent}</output>}
      >
        <ReviewFormRating />
        <ReviewFormAspect name="size" label="Size" />
        <ReviewFormText withTitle />
      </ReviewForm>
    </div>
  );
};
