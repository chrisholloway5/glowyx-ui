import { ScrollFade } from "glowyx-ui";

const chapters = [
  "Before you sow",
  "Reading the soil",
  "The first bed",
  "Seeds and seedlings",
  "Watering",
  "Neighbours in the bed",
  "Slugs and other guests",
  "Harvest",
  "Keeping seeds",
  "The garden in winter",
];

export default function ScrollFadeShadow() {
  return (
    <div className="flex h-72 w-full max-w-xl flex-col overflow-hidden rounded-lg border border-border bg-card text-sm">
      <h3 className="border-border border-b px-4 py-3 font-medium">A garden in one year</h3>
      <div className="flex min-h-0 flex-1">
        <ScrollFade
          variant="shadow"
          size={4}
          render={<nav />}
          aria-label="Chapters"
          className="w-2/5 border-border border-e p-2"
        >
          {chapters.map((chapter) => (
            <a
              key={chapter}
              href="#chapter"
              className="block rounded-sm px-2 py-2 hover:bg-muted focus-visible:outline-hidden focus-visible:ring-[3px] focus-visible:ring-ring focus-visible:ring-inset"
            >
              {chapter}
            </a>
          ))}
        </ScrollFade>
        <ScrollFade
          variant="shadow"
          size={4}
          aria-label="Before you sow"
          className="flex flex-1 flex-col gap-3 p-4 leading-relaxed"
        >
          <p>
            Watch the place for a few days before you dig. Where does the sun stand at noon, and
            where does the water stay after rain?
          </p>
          <p>
            Most vegetables want six hours of sun. Lettuce, spinach and peas are content with less,
            and are glad of some shade in July.
          </p>
          <p>
            Start small. One bed of two by one metres feeds nobody, but it teaches you everything
            the larger one needs next year.
          </p>
          <p>Write down what you sow and when. In March you will not remember it.</p>
        </ScrollFade>
      </div>
    </div>
  );
}
