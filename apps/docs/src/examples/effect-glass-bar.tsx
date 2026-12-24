import { Button, ScrollArea } from "glowyx-ui";

const stops = [
  {
    name: "Lighthouse",
    about: "Two hundred steps, and the whole coast.",
    colours: "gradient-late-sun",
  },
  {
    name: "Tide pools",
    about: "At low water only. Bring shoes for wet rock.",
    colours: "gradient-shallows",
  },
  { name: "Old quarry", about: "Slate, ferns and an echo.", colours: "gradient-undergrowth" },
  { name: "Net lofts", about: "Black timber, tall as a ship.", colours: "gradient-brick-kiln" },
];

export default function EffectGlassBar() {
  return (
    <ScrollArea
      aria-label="Coast walk"
      className="h-80 w-full max-w-md rounded-xl border border-border"
    >
      <div className="glass-medium-card sticky top-0 z-10 flex items-center justify-between gap-3 px-4 py-3">
        <p className="font-medium text-sm">Coast walk, 9 km</p>
        <Button size="sm">Save</Button>
      </div>
      <ol className="flex flex-col gap-6 p-4">
        {stops.map(({ name, about, colours }) => (
          <li key={name} className="flex flex-col gap-1">
            <span aria-hidden="true" className={`mb-2 h-28 rounded-lg ${colours}`} />
            <span className="font-medium text-sm">{name}</span>
            <span className="text-muted-foreground text-sm">{about}</span>
          </li>
        ))}
      </ol>
    </ScrollArea>
  );
}
