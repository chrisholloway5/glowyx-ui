import { WeightText } from "glowyx-ui";

const titles = ["Cast off", "Hoist the sail", "Hold the course", "Drop the anchor"];

export default function WeightTextScroll() {
  return (
    <section
      aria-label="A day at sea"
      // biome-ignore lint/a11y/noNoninteractiveTabindex: A box that scrolls has to be reached by keyboard.
      tabIndex={0}
      className="relative h-72 w-full max-w-md overflow-y-auto rounded-lg border px-6 focus-visible:outline-3 focus-visible:outline-ring"
    >
      <p className="pt-6 text-muted-foreground text-sm">Scroll down</p>
      {titles.map((title) => (
        <h3 key={title} className="py-14 text-4xl">
          <WeightText motion="scroll">{title}</WeightText>
        </h3>
      ))}
    </section>
  );
}
