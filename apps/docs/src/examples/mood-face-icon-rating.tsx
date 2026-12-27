"use client";

import { Field, FieldLabel, MoodFaceIcon, Rating } from "glowyx-ui";

const answers = ["No answer", "Very bad", "Bad", "All right", "Good", "Very good"];

export default function MoodFaceIconRating() {
  return (
    <Field name="visit">
      <FieldLabel>How was your visit?</FieldLabel>
      <Rating
        size="lg"
        defaultValue={4}
        icons={[1, 2, 3, 4, 5].map((stars) => (
          <MoodFaceIcon key={stars} value={stars} min={1} max={5} />
        ))}
        labels={(value) => answers[value] ?? ""}
      />
    </Field>
  );
}
