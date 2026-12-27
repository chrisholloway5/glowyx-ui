import {
  Carousel,
  CarouselIndicator,
  CarouselNext,
  CarouselPrevious,
  CarouselSlide,
  CarouselViewport,
  SamplePicture,
} from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type carousel from "../content/items/carousel.ts";

const scenes = ["harbour", "hills", "street", "room"] as const;
const thumbnails = scenes.map((scene, at) => (
  <SamplePicture key={scene} scene={scene} label={`Picture ${at + 1}`} className="object-cover" />
));

export default function CarouselVariant({
  indicator,
  placement,
  controls,
  orientation,
}: CombinationOf<typeof carousel>) {
  return (
    <Carousel
      label="Four pictures"
      defaultIndex={1}
      controls={controls}
      orientation={orientation}
      className="w-80 max-w-full"
    >
      <CarouselViewport className={orientation === "vertical" ? "h-56" : undefined}>
        {scenes.map((scene, at) => (
          <CarouselSlide key={scene}>
            <SamplePicture
              scene={scene}
              label={`Picture ${at + 1}`}
              className={
                orientation === "vertical"
                  ? "h-full w-full rounded-xl object-cover"
                  : "aspect-3/2 w-full rounded-xl object-cover"
              }
            />
          </CarouselSlide>
        ))}
      </CarouselViewport>
      <CarouselPrevious />
      <CarouselNext />
      {indicator !== "none" && (
        <CarouselIndicator
          variant={indicator}
          placement={placement}
          renderThumbnail={(at) => thumbnails[at]}
        />
      )}
    </Carousel>
  );
}
