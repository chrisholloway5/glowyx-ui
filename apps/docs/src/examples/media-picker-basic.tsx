"use client";

import {
  Button,
  Field,
  FieldDescription,
  FieldLabel,
  type MediaAsset,
  MediaPicker,
  MediaPickerContent,
  MediaPickerTrigger,
  SamplePicture,
  type SampleScene,
} from "glowyx-ui";
import { useState } from "react";

const scenes: Record<string, SampleScene> = {
  harbour: "harbour",
  hills: "hills",
  street: "street",
  table: "table",
  room: "room",
  workshop: "workshop",
};

const assets: MediaAsset[] = [
  { id: "harbour", name: "harbour.jpg", alt: "Sailing boats at the quay" },
  { id: "hills", name: "hills-at-dusk.jpg", alt: "Hills under a low sun" },
  { id: "street", name: "old-street.jpg", alt: "A street of narrow houses" },
  { id: "table", name: "breakfast.jpg", alt: "A table laid for two" },
  { id: "room", name: "reading-room.jpg", alt: "A chair beside a window" },
  { id: "workshop", name: "workshop.jpg", alt: "A bench with tools" },
].map((asset, index) => ({
  ...asset,
  src: `/photos/${asset.name}`,
  width: 1200,
  height: 800,
  bytes: 248_000 + index * 41_000,
}));

// With pictures at real addresses you need no such function.
const renderPicture = ({ id }: MediaAsset) => (
  <SamplePicture scene={scenes[id] ?? "stage"} className="size-full" />
);

export default function MediaPickerBasic() {
  const [cover, setCover] = useState<string | null>("harbour");
  const chosen = assets.find(({ id }) => id === cover);
  return (
    <Field name="cover" className="w-full max-w-sm">
      <FieldLabel>Cover picture</FieldLabel>
      {chosen && (
        <div className="aspect-3/2 overflow-hidden rounded-lg">{renderPicture(chosen)}</div>
      )}
      <div className="flex gap-2">
        <MediaPicker
          assets={assets}
          kinds={["image"]}
          value={cover}
          onValueChange={setCover}
          renderPicture={renderPicture}
        >
          <MediaPickerTrigger>{chosen ? "Replace" : "Choose a picture"}</MediaPickerTrigger>
          <MediaPickerContent title="Choose a cover picture" />
        </MediaPicker>
        {chosen && (
          <Button variant="ghost" onClick={() => setCover(null)}>
            Remove
          </Button>
        )}
      </div>
      <FieldDescription>It stands at the top of the page.</FieldDescription>
    </Field>
  );
}
