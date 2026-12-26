import {
  Carousel,
  CarouselIndicator,
  CarouselNext,
  CarouselPrevious,
  CarouselSlide,
  CarouselViewport,
  SamplePicture,
} from "glowyx-ui";

const walks = [
  { scene: "hills", name: "Over the ridge", length: "14 km" },
  { scene: "harbour", name: "Round the harbour", length: "5 km" },
  { scene: "street", name: "Through the old town", length: "3 km" },
  { scene: "facade", name: "Along the terraces", length: "7 km" },
  { scene: "site", name: "To the new bridge", length: "9 km" },
] as const;

export default function CarouselPeek() {
  return (
    <Carousel label="Walks" align="center" perView={1.4} defaultIndex={1} className="w-full">
      <CarouselViewport>
        {walks.map(({ scene, name, length }) => (
          <CarouselSlide key={scene} className="group">
            <figure className="m-0">
              <SamplePicture
                scene={scene}
                label=""
                className="aspect-video w-full rounded-xl object-cover"
              />
              <figcaption className="mt-3 flex justify-between gap-4 opacity-0 transition-opacity duration-300 group-data-current:opacity-100 motion-reduce:transition-none">
                <span className="font-medium">{name}</span>
                <span className="whitespace-nowrap text-muted-foreground">{length}</span>
              </figcaption>
            </figure>
          </CarouselSlide>
        ))}
      </CarouselViewport>
      <CarouselPrevious />
      <CarouselNext />
      <CarouselIndicator variant="count" />
    </Carousel>
  );
}
