import {
  Carousel,
  CarouselIndicator,
  CarouselNext,
  CarouselPrevious,
  CarouselSlide,
  CarouselViewport,
} from "glowyx-ui";

const news = [
  {
    title: "The slipway opens again",
    day: "2 March",
    text: "The new boards are in. Boats up to nine metres can go down from Monday.",
  },
  {
    title: "Fuel berth closed for a morning",
    day: "26 February",
    text: "The pump gets a new hose on Thursday, from eight until noon.",
  },
  {
    title: "Two moorings free for the summer",
    day: "19 February",
    text: "Both are on the inner side, with water and power. Ask at the office.",
  },
  {
    title: "Harbour supper",
    day: "11 February",
    text: "Soup, bread and a film about the lifeboat. Bring a chair.",
  },
];

export default function CarouselVertical() {
  return (
    <Carousel
      label="News from the harbour"
      orientation="vertical"
      perView={2}
      controls="below"
      className="w-full max-w-md"
    >
      <CarouselViewport className="h-80">
        {news.map(({ title, day, text }) => (
          <CarouselSlide key={title}>
            <article className="flex h-full flex-col justify-center rounded-xl bg-muted px-6 py-4">
              <p className="m-0 text-muted-foreground text-sm">{day}</p>
              <h3 className="m-0 mt-1 font-semibold">{title}</h3>
              <p className="m-0 mt-1 text-sm">{text}</p>
            </article>
          </CarouselSlide>
        ))}
      </CarouselViewport>
      <CarouselPrevious />
      <CarouselNext />
      <CarouselIndicator />
    </Carousel>
  );
}
