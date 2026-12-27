"use client";

import { Button, PhotoGrid, type PhotoGridPhoto, SamplePicture, type SampleScene } from "glowyx-ui";
import { useState } from "react";

const scenes = ["harbour", "hills", "street", "table", "room", "workshop", "dish", "stage"];

const all = scenes.map((scene, at) => ({
  id: scene,
  src: `/photos/${scene}.jpg`,
  alt: `The ${scene}`,
  width: at % 3 === 1 ? 900 : 1500,
  height: at % 3 === 1 ? 1100 : 1000,
}));

/** Outside of the component, so that a press draws one photo again and not all. */
const renderPhoto = ({ id, alt }: PhotoGridPhoto) => (
  <SamplePicture scene={id as SampleScene} label={alt} />
);

export default function PhotoGridSelect() {
  const [photos, setPhotos] = useState(all);
  const [value, setValue] = useState(["hills", "street"]);

  return (
    <div className="flex w-full max-w-3xl flex-col gap-3">
      <div className="flex flex-wrap items-center gap-2">
        <p className="me-auto">
          {photos.length > 0 ? `${value.length} of ${photos.length} selected` : "No photos left."}
        </p>
        {photos.length > 0 ? (
          <>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setValue(value.length > 0 ? [] : photos.map(({ id }) => id))}
            >
              {value.length > 0 ? "Select none" : "Select all"}
            </Button>
            <Button
              variant="destructive"
              size="sm"
              disabled={value.length === 0}
              onClick={() => {
                setPhotos(photos.filter(({ id }) => !value.includes(id)));
                setValue([]);
              }}
            >
              Delete
            </Button>
          </>
        ) : (
          <Button size="sm" onClick={() => setPhotos(all)}>
            Bring them back
          </Button>
        )}
      </div>
      <PhotoGrid
        photos={photos}
        label="Photos of the summer"
        rowHeight={150}
        selectable
        value={value}
        onValueChange={setValue}
        renderPhoto={renderPhoto}
      />
    </div>
  );
}
