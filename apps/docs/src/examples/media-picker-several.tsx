"use client";

import {
  type MediaAsset,
  MediaPicker,
  MediaPickerContent,
  MediaPickerTrigger,
  SamplePicture,
  type SampleScene,
} from "glowyx-ui";
import { useState } from "react";

const scenes: SampleScene[] = [
  "room",
  "studio",
  "table",
  "dish",
  "street",
  "harbour",
  "hills",
  "facade",
];
const assets: MediaAsset[] = scenes.map((scene) => ({
  id: scene,
  name: `${scene}.jpg`,
  src: `/photos/${scene}.jpg`,
}));

// With pictures at real addresses you need no such function.
const renderPicture = ({ id }: MediaAsset) => (
  <SamplePicture scene={id as SampleScene} label="" className="size-full" />
);

export default function MediaPickerSeveral() {
  const [photos, setPhotos] = useState<readonly string[]>(["room", "table", "street"]);
  return (
    <div className="flex w-full max-w-md flex-col items-start gap-3">
      <ol aria-label="Photos of the flat" className="grid w-full grid-cols-3 gap-2">
        {photos.map((id) => (
          <li key={id} className="aspect-square overflow-hidden rounded-md">
            <SamplePicture scene={id as SampleScene} className="size-full" />
          </li>
        ))}
      </ol>
      <MediaPicker
        multiple
        max={6}
        assets={assets}
        value={photos}
        onValueChange={setPhotos}
        renderPicture={renderPicture}
        details={false}
      >
        <MediaPickerTrigger>Change the photos</MediaPickerTrigger>
        <MediaPickerContent
          title="Photos of the flat"
          description="Up to six. They are shown in the order in which you choose them."
          size="lg"
        />
      </MediaPicker>
    </div>
  );
}
