import {
  Carousel,
  CarouselIndicator,
  CarouselRotation,
  CarouselSlide,
  CarouselViewport,
  SamplePortrait,
  type Testimonial,
  TestimonialFigure,
} from "glowyx-ui";

// Nobody has said these. Put your customers' words in their place, and delete `sample`.
const quotes: Testimonial[] = [
  {
    id: "kitchen",
    text: "Say what took them an afternoon before, and how long it takes now.",
    person: {
      name: "Customer name",
      role: "Head chef",
      picture: <SamplePortrait seed={7} crop="head" />,
    },
    sample: true,
  },
  {
    id: "clinic",
    text: "The second one is about something else: a doubt they had, and what became of it once they had tried.",
    person: {
      name: "Customer name",
      role: "Practice manager",
      picture: <SamplePortrait seed={2} crop="head" />,
    },
    sample: true,
  },
  {
    id: "school",
    text: "The last one is short.",
    person: {
      name: "Customer name",
      role: "Piano teacher",
      picture: <SamplePortrait seed={6} crop="head" />,
    },
    sample: true,
  },
];

export default function CarouselRotationExample() {
  return (
    <Carousel
      label="What customers say"
      interval={8000}
      transition="fade"
      controls="below"
      className="w-full max-w-lg"
    >
      <CarouselRotation />
      <CarouselViewport>
        {quotes.map((quote) => (
          <CarouselSlide key={quote.id}>
            <TestimonialFigure quote={quote} />
          </CarouselSlide>
        ))}
      </CarouselViewport>
      <CarouselIndicator variant="bars" />
    </Carousel>
  );
}
