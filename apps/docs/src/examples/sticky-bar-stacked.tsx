import { Button, StickyBar } from "glowyx-ui";

const days = [
  { day: "Friday", talks: ["Doors and coffee", "What a map leaves out", "Paper that lasts"] },
  { day: "Saturday", talks: ["Folding without glue", "Ink from walnuts", "Letters by lamplight"] },
  { day: "Sunday", talks: ["Mending an old atlas", "The smallest book", "Goodbye and cake"] },
];

export default function StickyBarStacked() {
  return (
    <div className="h-96 w-full max-w-lg overflow-y-auto rounded-xl border border-border bg-background">
      <StickyBar
        variant="surface"
        render={<header />}
        className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 px-5 py-3"
      >
        <span className="font-semibold">Paper Days</span>
        <Button size="sm">Get a ticket</Button>
      </StickyBar>
      <div className="px-5 pt-6 pb-4">
        <h3 className="font-semibold text-2xl">Three days about paper</h3>
        <p className="mt-2 text-muted-foreground text-sm leading-6">
          Talks in the old print works by the canal. Each lasts forty minutes, with time to ask.
        </p>
      </div>
      {/* Below the first bar, however many lines that one takes. */}
      <StickyBar variant="surface" render={<nav aria-label="Days" />} className="px-5 py-2">
        <ul className="flex flex-wrap gap-1">
          {days.map(({ day }) => (
            <li key={day}>
              <Button
                variant="ghost"
                size="sm"
                render={<a href={`#${day}`} />}
                nativeButton={false}
              >
                {day}
              </Button>
            </li>
          ))}
        </ul>
      </StickyBar>
      <div className="space-y-8 px-5 pt-4 pb-6">
        {days.map(({ day, talks }) => (
          <section key={day} id={day}>
            <h4 className="font-semibold text-lg">{day}</h4>
            <ul className="mt-2 divide-y divide-border">
              {talks.map((talk) => (
                <li key={talk} className="py-4 text-sm">
                  {talk}
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </div>
  );
}
