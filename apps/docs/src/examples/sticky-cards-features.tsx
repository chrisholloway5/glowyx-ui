import {
  Card,
  CardContent,
  CardDescription,
  CardTitle,
  SamplePicture,
  type SamplePictureProps,
  ScrollBox,
  StickyCard,
  StickyCards,
} from "glowyx-ui";

const reasons: { scene: SamplePictureProps["scene"]; title: string; text: string }[] = [
  {
    scene: "harbour",
    title: "Five boats a day",
    text: "The first one leaves at six, and there is always room for a bicycle.",
  },
  {
    scene: "street",
    title: "No cars on the island",
    text: "Children walk to school by themselves. Parcels come by handcart.",
  },
  {
    scene: "table",
    title: "Supper at the long table",
    text: "Every Thursday the inn cooks one pot for whoever comes by.",
  },
  {
    scene: "room",
    title: "Eleven rooms",
    text: "Each with a stove, a desk and a window to the sea.",
  },
];

export default function StickyCardsFeatures() {
  return (
    // A page needs no such box: the cards are then held at the top of the window.
    <ScrollBox
      axis="y"
      label="Four reasons to come"
      className="h-[28rem] w-full rounded-lg border border-border bg-background [--glowyx-sticky-top:0px]"
    >
      <p className="px-6 pt-8 pb-10 text-center text-muted-foreground">Scroll down in this box.</p>
      <StickyCards className="mx-auto w-full max-w-xl px-4">
        {reasons.map(({ scene, title, text }) => (
          <StickyCard key={title}>
            <Card className="overflow-hidden py-0 sm:flex-row sm:gap-0">
              <SamplePicture scene={scene} label="" className="h-36 w-full sm:h-64 sm:w-1/2" />
              <CardContent className="flex flex-col justify-center gap-2 pb-6 sm:w-1/2 sm:pt-6">
                <CardTitle render={<h4 />}>{title}</CardTitle>
                <CardDescription>{text}</CardDescription>
              </CardContent>
            </Card>
          </StickyCard>
        ))}
      </StickyCards>
      <p className="px-6 py-16 text-center text-muted-foreground">Open from Easter to October.</p>
    </ScrollBox>
  );
}
