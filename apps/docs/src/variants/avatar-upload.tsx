"use client";

import { AvatarUpload } from "glowyx-ui";
import { useEffect, useRef } from "react";
import type { CombinationOf } from "../content/item.ts";
import type avatarUpload from "../content/items/avatar-upload.ts";

const drawing = (sky: string) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96" viewBox="0 0 96 96"><rect width="96" height="96" fill="${sky}"/><circle cx="48" cy="38" r="16" fill="#4338ca"/><path d="M16 96c0-20 14-34 32-34s32 14 32 34z" fill="#4338ca"/></svg>`;
const present = `data:image/svg+xml,${encodeURIComponent(drawing("#c7d2fe"))}`;

export default function AvatarUploadVariant({
  layout,
  shape,
  size,
  state,
}: CombinationOf<typeof avatarUpload>) {
  const root = useRef<HTMLElement>(null);
  const isSending = state === "uploading" || state === "error";

  // Only a file that somebody chose is sent.
  useEffect(() => {
    const input = root.current?.querySelector<HTMLInputElement>("input[type=file]");
    if (!isSending || !input || typeof DataTransfer === "undefined") return;
    const data = new DataTransfer();
    data.items.add(new File([drawing("#fbcfe8")], "new.svg", { type: "image/svg+xml" }));
    input.files = data.files;
    input.dispatchEvent(new Event("change", { bubbles: true }));
  }, [isSending]);

  return (
    <AvatarUpload
      ref={root}
      // Until the file is chosen, this is all that tells it from the picture alone.
      data-sending={isSending ? state : undefined}
      personName="Ada Lovelace"
      src={state === "empty" ? null : present}
      accept="image/*"
      crop={false}
      onUpload={(_file, { onProgress }) => {
        if (state === "error") return Promise.reject(new Error("offline"));
        onProgress(0.6);
        return new Promise(() => {});
      }}
      disabled={state === "disabled"}
      {...{ layout, shape, size }}
    />
  );
}
