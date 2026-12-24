"use client";

import { Field, FieldDescription, FieldLabel, TagsInput } from "glowyx-ui";
import { useState } from "react";

export default function TagsInputLimit() {
  const [topics, setTopics] = useState(["Bread", "Cheese", "Wine", "Olive oil"]);
  return (
    <Field name="topics" className="w-full max-w-sm">
      <FieldLabel>Topics of your stall</FieldLabel>
      <TagsInput max={5} value={topics} onValueChange={setTopics} />
      <FieldDescription>{topics.length} of 5. Visitors find you by them.</FieldDescription>
    </Field>
  );
}
