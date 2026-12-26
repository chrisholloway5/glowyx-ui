import {
  Carousel,
  CarouselIndicator,
  CarouselNext,
  CarouselPrevious,
  CarouselSlide,
  CarouselViewport,
  SamplePicture,
} from "glowyx-ui";

const rooms = [
  { scene: "room", seed: 2, label: "The front room, with a window over the harbour" },
  { scene: "studio", seed: 1, label: "The studio under the roof" },
  { scene: "table", seed: 4, label: "A long table, laid for breakfast" },
  { scene: "harbour", seed: 3, label: "The view from the balcony" },
] as const;

export default function CarouselBasic() {
  return (
    <Carousel label="The guest house" className="w-full max-w-2xl">
      <CarouselViewport>
        {rooms.map(({ scene, seed, label }) => (
          <CarouselSlide key={scene}>
            <SamplePicture
              scene={scene}
              seed={seed}
              label={label}
              className="aspect-3/2 w-full rounded-xl object-cover"
            />
          </CarouselSlide>
        ))}
      </CarouselViewport>
      <CarouselPrevious />
      <CarouselNext />
      <CarouselIndicator />
    </Carousel>
  );
}
