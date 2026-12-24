"use client";

import { Field, FieldDescription, FieldLabel, Textarea, useAnnounce } from "glowyx-ui";
import { useState } from "react";

const most = 120;

export default function UseAnnounceCount() {
  const [text, setText] = useState("We arrive on Friday at about nine in the evening.");
  const { announce, region } = useAnnounce({ delay: 1000 });
  const left = (value: string) => `${most - value.length} characters left`;

  return (
    <Field className="w-full max-w-sm">
      <FieldLabel>Message to your host</FieldLabel>
      <Textarea
        maxLength={most}
        value={text}
        onValueChange={(next) => {
          setText(next);
          announce(left(next));
        }}
      />
      <FieldDescription>{left(text)}</FieldDescription>
      {region}
    </Field>
  );
}
