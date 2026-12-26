"use client";

import { ColorSwatchPicker, Field, FieldLabel, ImageGallery } from "glowyx-ui";
import { useState } from "react";

/** Drawn here so that nothing has to be loaded. Yours are files: src: "/chair-rust.jpg". */
const draw = (shapes: string) =>
  `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="900" height="900">${shapes}</svg>`,
  )}`;

const colors = [
  { value: "#b4532a", name: "Rust" },
  { value: "#4d6b3c", name: "Moss" },
  { value: "#2b4a74", name: "Midnight" },
];

/** Those of one colour, and the box, which is the same for all. */
const photosOf = ({ value, name }: (typeof colors)[number]) => [
  {
    src: draw(
      `<path stroke="#6d4c33" stroke-width="26" stroke-linecap="round" d="M300 600l-50 190M600 600l50 190"/><path fill="${value}" d="M270 200q180-50 360 0l-20 270H290zM240 470h420v120q0 30-30 30H270q-30 0-30-30z"/>`,
    ),
    alt: `The chair in ${name.toLowerCase()}, from the front`,
    label: "Front",
  },
  {
    src: draw(
      `<path stroke="#6d4c33" stroke-width="26" stroke-linecap="round" d="M330 600l-30 190M600 600l40 190"/><path fill="${value}" d="M290 190h70l40 290h230q40 0 40 60t-40 60H340q-30 0-34-30z"/>`,
    ),
    alt: `The chair in ${name.toLowerCase()}, from the side`,
    label: "Side",
  },
  {
    src: draw(
      '<path fill="#c79f6f" d="M190 260h520v430H190z"/><path fill="#a97f4f" d="M430 260h40v430h-40z"/><path stroke="#7c5b36" stroke-width="12" fill="none" d="M560 600v-70h70v70zM560 530l-10-60M630 530l10-60"/>',
    ),
    alt: "The flat box that the chair comes in",
    label: "Box",
  },
];

export default function ImageGalleryByColor() {
  const [color, setColor] = useState(colors[0]?.value ?? "");
  const chosen = colors.find(({ value }) => value === color);

  return (
    <div className="flex w-full max-w-sm flex-col gap-6">
      <ImageGallery label="Reading chair" items={chosen ? photosOf(chosen) : []} />
      <Field name="fabric">
        <FieldLabel>Fabric</FieldLabel>
        <ColorSwatchPicker colors={colors} showName value={color} onValueChange={setColor} />
      </Field>
    </div>
  );
}
