"use client";

import { Field, FieldLabel, Rating } from "glowyx-ui";
import { Annoyed, Frown, Laugh, Meh, Smile } from "lucide-react";

const answers = ["No answer", "Very bad", "Bad", "All right", "Good", "Very good"];

export default function RatingFaces() {
  return (
    <Field name="visit">
      <FieldLabel>How was your visit?</FieldLabel>
      <Rating
        size="lg"
        defaultValue={4}
        icons={[
          <Frown key="1" />,
          <Annoyed key="2" />,
          <Meh key="3" />,
          <Smile key="4" />,
          <Laugh key="5" />,
        ]}
        labels={(value) => answers[value] ?? ""}
      />
    </Field>
  );
}
