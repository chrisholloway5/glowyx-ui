import { ScrollFade } from "glowyx-ui";

const stops = [
  "Harbour gate",
  "Fish market",
  "Old rope works",
  "St Anne's church",
  "Town hall",
  "Library",
  "Botanical garden",
  "University",
  "Swimming hall",
  "Miller's bridge",
  "Hospital",
  "Tram depot",
];

export default function ScrollFadeBasic() {
  return (
    <div className="w-full max-w-xs rounded-lg border border-border bg-card p-4">
      <h3 className="font-medium text-sm" id="stops">
        Line 4, all stops
      </h3>
      <ScrollFade aria-labelledby="stops" className="mt-3 h-44">
        <ol className="flex flex-col gap-3 text-sm">
          {stops.map((stop, index) => (
            <li key={stop} className="flex justify-between gap-4">
              {stop}
              <span className="text-muted-foreground tabular-nums">{index * 3} min</span>
            </li>
          ))}
        </ol>
      </ScrollFade>
    </div>
  );
}
