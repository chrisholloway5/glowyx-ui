import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Carousel,
  CarouselIndicator,
  CarouselNext,
  CarouselPrevious,
  CarouselSlide,
  CarouselViewport,
  Heading,
} from "glowyx-ui";

const courses = [
  {
    title: "Splices and knots",
    when: "Saturday, 9 to 12",
    text: "Six that hold, and when to use which.",
  },
  {
    title: "Reading the tide",
    when: "Sunday, 10 to 13",
    text: "From the table to the time you cast off.",
  },
  {
    title: "First day on the water",
    when: "Monday, 9 to 16",
    text: "Two in a boat, with a teacher beside you.",
  },
  {
    title: "Engines, without fear",
    when: "Tuesday, 17 to 20",
    text: "What to look at before you call for help.",
  },
  {
    title: "Weather for sailors",
    when: "Thursday, 18 to 20",
    text: "Clouds, pressure and the harbour's own wind.",
  },
  {
    title: "Night in the bay",
    when: "Friday, 20 to 23",
    text: "Lights, marks, and tea on the way back.",
  },
];

export default function CarouselSeveral() {
  return (
    <Carousel
      label="Courses this week"
      perView={{ base: 1.15, sm: 2, lg: 3 }}
      perMove="page"
      controls="below"
      className="w-full"
    >
      <div className="flex items-center gap-2">
        <Heading level={2} size="title-lg" className="me-auto">
          Courses this week
        </Heading>
        <CarouselPrevious />
        <CarouselNext />
      </div>
      <CarouselViewport>
        {courses.map(({ title, when, text }) => (
          <CarouselSlide key={title}>
            <Card className="h-full">
              <CardHeader>
                <CardTitle>{title}</CardTitle>
                <CardDescription>{when}</CardDescription>
              </CardHeader>
              <CardContent>{text}</CardContent>
            </Card>
          </CarouselSlide>
        ))}
      </CarouselViewport>
      <CarouselIndicator variant="progress" />
    </Carousel>
  );
}
