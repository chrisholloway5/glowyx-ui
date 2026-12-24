"use client";

import { Field, FieldLabel, GeneratedImage, Textarea } from "glowyx-ui";
import { useRef } from "react";

export default function GeneratedImageDeclined() {
  const request = useRef<HTMLTextAreaElement>(null);

  return (
    <div className="flex w-full max-w-80 flex-col gap-4">
      <GeneratedImage
        status="error"
        alt="No picture"
        error="We don’t make pictures of real people. Describe somebody you made up instead."
        labels={{ retry: "Change the request" }}
        onRetry={() => request.current?.select()}
      />
      <Field>
        <FieldLabel>What to draw</FieldLabel>
        <Textarea ref={request} defaultValue="My neighbour as a pirate" rows={2} />
      </Field>
    </div>
  );
}
