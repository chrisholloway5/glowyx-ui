"use client";

import {
  Avatar,
  AvatarFallback,
  AvatarImage,
  Field,
  FieldDescription,
  FieldLabel,
  Input,
  useObjectUrl,
} from "glowyx-ui";
import { useState } from "react";

// What a server would have saved: an address. Inline here, so that nothing has to be loaded.
const saved = `data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96"><rect width="96" height="96" fill="#c7d2fe"/><circle cx="48" cy="38" r="16" fill="#4338ca"/><path d="M16 96c0-20 14-34 32-34s32 14 32 34z" fill="#4338ca"/></svg>',
)}`;

function Portrait({ picture }: { picture: File | string | null }) {
  return (
    <Avatar size="lg">
      <AvatarImage src={useObjectUrl(picture)} alt="Jo Doyle" />
      <AvatarFallback>JD</AvatarFallback>
    </Avatar>
  );
}

export default function UseObjectUrlSaved() {
  const [picture, setPicture] = useState<File | string>(saved);

  return (
    <div className="flex w-full max-w-sm items-start gap-4">
      <Portrait picture={picture} />
      <Field className="min-w-0 flex-1">
        <FieldLabel>New portrait</FieldLabel>
        <Input
          type="file"
          accept="image/png,image/jpeg,image/webp"
          onChange={(event) => setPicture(event.currentTarget.files?.[0] ?? saved)}
        />
        <FieldDescription>Without a new one, the saved portrait stays.</FieldDescription>
      </Field>
    </div>
  );
}
