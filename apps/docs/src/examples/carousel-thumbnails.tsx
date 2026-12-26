"use client";

import {
  Carousel,
  CarouselIndicator,
  CarouselNext,
  CarouselPrevious,
  CarouselSlide,
  CarouselViewport,
  SamplePicture,
} from "glowyx-ui";

const pictures = [
  { scene: "object", light: "day", label: "The lamp from the front" },
  { scene: "table", light: "dusk", label: "The lamp on a table, in the evening" },
  { scene: "workshop", light: "day", label: "The shade, before it is painted" },
  { scene: "room", light: "dusk", label: "Two of them in a hall" },
  { scene: "studio", light: "day", label: "The switch, from close by" },
] as const;

function Picture({ at, className }: { at: number; className: string }) {
  const picture = pictures[at];
  return picture && <SamplePicture {...picture} seed={at + 1} className={className} />;
}

export default function CarouselThumbnails() {
  return (
    <Carousel label="Pictures of the lamp" className="w-full max-w-xl">
      <CarouselViewport>
        {pictures.map(({ label }, at) => (
          <CarouselSlide key={label}>
            <Picture at={at} className="aspect-4/3 w-full rounded-xl object-cover" />
          </CarouselSlide>
        ))}
      </CarouselViewport>
      <CarouselPrevious />
      <CarouselNext />
      <CarouselIndicator
        variant="thumbnails"
        renderThumbnail={(at) => <Picture at={at} className="object-cover" />}
      />
    </Carousel>
  );
}
