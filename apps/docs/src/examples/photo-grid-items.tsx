"use client";

import {
  Badge,
  CircularProgress,
  PhotoGrid,
  PhotoGridItem,
  SamplePicture,
  type SampleScene,
} from "glowyx-ui";

const photos = [
  { id: "room", alt: "The front room", done: 100 },
  { id: "table", alt: "The kitchen table", done: 100 },
  { id: "facade", alt: "The house from the street", done: 72 },
  { id: "studio", alt: "The room under the roof", done: 18 },
];

export default function PhotoGridItems() {
  return (
    <PhotoGrid
      label="Photos of the flat"
      layout="squares"
      gap="md"
      rowHeight={140}
      className="max-w-2xl"
      renderPhoto={({ id, alt }) => <SamplePicture scene={id as SampleScene} label={alt} />}
    >
      {photos.map(({ id, alt, done }, at) => (
        <PhotoGridItem key={id} photo={{ id, src: `/flat/${id}.jpg`, alt }}>
          {at === 0 && <Badge className="absolute start-2 top-2">Cover</Badge>}
          {done < 100 && (
            <div className="absolute inset-0 grid place-items-center bg-background/70">
              <CircularProgress value={done} aria-label={`Uploading ${alt}`} />
            </div>
          )}
        </PhotoGridItem>
      ))}
    </PhotoGrid>
  );
}
