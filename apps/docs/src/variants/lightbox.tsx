"use client";

import { Button, Lightbox, LightboxContent, type LightboxItem } from "glowyx-ui";
import { useState } from "react";
import type { CombinationOf } from "../content/item.ts";
import type lightbox from "../content/items/lightbox.ts";

const draw = (sky: string, hill: string) =>
  `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="800"><path fill="${sky}" d="M0 0h1200v800H0z"/><circle cx="860" cy="250" r="90" fill="#fff4d2"/><path fill="${hill}" d="M0 620l340-280 260 220 220-150 380 300v90H0z"/></svg>`,
  )}`;

const size = { width: 1200, height: 800 };
const photos: LightboxItem[] = [
  {
    src: draw("#f4c9a4", "#4a5a7c"),
    alt: "Hills in the evening",
    caption: "Seen from the hut.",
    ...size,
  },
  {
    src: draw("#bcd8ee", "#4c7a5c"),
    alt: "Hills at noon",
    caption: "The same hills at noon.",
    ...size,
  },
];
const [first, ...others] = photos;
const items = {
  loaded: photos,
  // Nothing is asked for: no picture can be read from this.
  error: [{ ...first, src: "data:image/png,broken", alt: "Hills in the evening" }, ...others],
};

/** The button, named after what it opens: those of a whole table can't be open at once. */
export default function LightboxVariant({
  backdrop,
  thumbnails,
  caption,
  state,
}: CombinationOf<typeof lightbox>) {
  const [open, setOpen] = useState(false);
  const name = [
    backdrop,
    thumbnails === "below" && "thumbnails",
    caption === "panel" && "panel",
    state === "error" && "error",
  ];
  return (
    <Lightbox items={items[state]} label="Hills" open={open} onOpenChange={setOpen}>
      <Button variant="outline" size="sm" onClick={() => setOpen(true)}>
        {name.filter(Boolean).join(", ")}
      </Button>
      <LightboxContent backdrop={backdrop} thumbnails={thumbnails} caption={caption} />
    </Lightbox>
  );
}
