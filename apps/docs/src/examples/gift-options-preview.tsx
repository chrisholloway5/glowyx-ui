"use client";

import { GiftOptions, GiftOptionsMessage, type GiftOptionsValue } from "glowyx-ui";
import { useState } from "react";

export default function GiftOptionsPreview() {
  const [value, setValue] = useState<GiftOptionsValue>({
    gift: true,
    to: "Mum",
    from: "Ada and Sam",
    message: "Happy birthday!\nThe lamp is for the reading corner.",
  });
  return (
    <GiftOptions
      value={value}
      onValueChange={setValue}
      maxLines={4}
      // The printer knows letters, digits and punctuation, and no emoji.
      allowed={/[\p{L}\p{M}\p{N}\p{P}\p{Sc}]/u}
      preview
      className="max-w-md"
    >
      <GiftOptionsMessage />
    </GiftOptions>
  );
}
