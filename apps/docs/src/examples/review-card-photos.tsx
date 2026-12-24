"use client";

import {
  Lightbox,
  ReviewCard,
  ReviewCardBody,
  ReviewCardHeader,
  ReviewCardPhotos,
} from "glowyx-ui";
import { useState } from "react";

/** Your reviews have photographs here. */
const picture = (wall: string, pot: string, leaf: string) =>
  `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="600"><rect width="600" height="600" fill="${wall}"/><path d="M0 440h600v160H0z" fill="#b98d5f"/><g fill="none" stroke="${leaf}" stroke-width="26" stroke-linecap="round"><path d="M300 330q-20-120-120-160M300 330q0-140 10-230M300 330q30-120 130-130"/></g><path d="M200 320h200l-26 170H226z" fill="${pot}"/><path d="M186 296h228v44H186z" fill="${pot}"/></svg>`,
  )}`;

const photos = [
  { src: picture("#e9e1d3", "#b4532f", "#4d6a45"), alt: "The pot on a window sill" },
  { src: picture("#cfdde4", "#b4532f", "#3e7a5c"), alt: "The same pot against a blue wall" },
  { src: picture("#efe3d0", "#8f3f22", "#6b7a34"), alt: "The glaze from close by" },
  { src: picture("#dcd6e6", "#c46a42", "#4d6a45"), alt: "The pot with a fern" },
  { src: picture("#e2e8d6", "#a24a2a", "#2f5a48"), alt: "The pot on the balcony" },
  { src: picture("#f1dccb", "#b4532f", "#59794a"), alt: "The pot in the evening" },
];

export default function ReviewCardWithPhotos() {
  const [open, setOpen] = useState(false);
  const [index, setIndex] = useState(0);
  return (
    <>
      <ReviewCard
        className="max-w-lg"
        rating={5}
        title="The red is deeper than in the picture"
        author="Jonas Berg"
        date="2026-10-18"
      >
        <ReviewCardHeader />
        <ReviewCardBody>
          It has stood in full sun for a month. The saucer is glazed below too, so it leaves no ring
          on wood.
        </ReviewCardBody>
        <ReviewCardPhotos
          photos={photos}
          onPhotoClick={(number) => {
            setIndex(number);
            setOpen(true);
          }}
        />
      </ReviewCard>
      <Lightbox
        items={photos}
        label="Photos by Jonas Berg"
        open={open}
        onOpenChange={setOpen}
        index={index}
        onIndexChange={setIndex}
      />
    </>
  );
}
