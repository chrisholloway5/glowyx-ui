"use client";

import {
  Field,
  FieldLabel,
  InlineAssist,
  type InlineAssistRequest,
  InlineAssistTrigger,
  Textarea,
} from "glowyx-ui";
import { useRef } from "react";

/** In place of your own model. */
async function* answer({ command, text }: InlineAssistRequest) {
  const words =
    command === "shorter" ? text.split(" ").slice(0, 9) : [...text.split(" "), "Thanks!"];
  for (const word of words) {
    await new Promise((resolve) => setTimeout(resolve, 60));
    yield `${word} `;
  }
}

export default function InlineAssistBasic() {
  const field = useRef<HTMLTextAreaElement>(null);

  return (
    <Field className="w-full max-w-lg">
      <FieldLabel>Message to the landlord</FieldLabel>
      <div className="relative">
        <Textarea
          ref={field}
          rows={4}
          className="pb-12"
          defaultValue="The heating in the hall has been cold since Tuesday, and the one in the kitchen makes a noise at night."
        />
        <InlineAssist
          field={field}
          commands={[
            { value: "shorter", label: "Shorter" },
            { value: "friendlier", label: "Friendlier" },
            { value: "spelling", label: "Fix spelling" },
            { value: "draft", label: "Write a first draft", when: "empty" },
          ]}
          onRequest={answer}
        >
          <InlineAssistTrigger className="absolute end-2 bottom-2" />
        </InlineAssist>
      </div>
    </Field>
  );
}
