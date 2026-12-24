import { AnimatedList, Card } from "glowyx-ui";

const features = [
  { title: "Starts without JavaScript", text: "The first animation is in the page's own CSS." },
  { title: "Stays a list", text: "Screen readers count its items and read them all." },
  { title: "Makes room", text: "Add an item, and the others slide out of its way." },
];

export default function AnimatedListFeatureList() {
  return (
    <AnimatedList color="var(--glow-2)" className="flex w-full max-w-sm flex-col gap-4">
      {features.map(({ title, text }) => (
        <Card key={title} render={<li />} className="gap-1 px-5 py-4 text-sm">
          <p className="font-semibold">{title}</p>
          <p className="text-muted-foreground">{text}</p>
        </Card>
      ))}
    </AnimatedList>
  );
}
