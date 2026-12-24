import {
  AnimatedCloudSunIcon,
  AnimatedLightningIcon,
  AnimatedRainIcon,
  AnimatedSunIcon,
  AnimatedWindIcon,
} from "glowyx-ui";

const days = [
  { day: "Monday", words: "Sunny", high: 24, low: 13, Icon: AnimatedSunIcon },
  { day: "Tuesday", words: "Some cloud", high: 22, low: 14, Icon: AnimatedCloudSunIcon },
  { day: "Wednesday", words: "Thunderstorms", high: 19, low: 13, Icon: AnimatedLightningIcon },
  { day: "Thursday", words: "Rain", high: 15, low: 10, Icon: AnimatedRainIcon },
  { day: "Friday", words: "Windy", high: 16, low: 9, Icon: AnimatedWindIcon },
];

export default function AnimatedWeatherForecast() {
  return (
    <ol className="w-full max-w-md divide-y divide-border rounded-lg border border-border bg-card px-4 text-card-foreground text-sm">
      {days.map(({ day, words, high, low, Icon }) => (
        <li key={day} className="flex flex-wrap items-center gap-x-3 gap-y-1 py-3">
          {/* Plays three times when it comes on screen, and rests then. */}
          <Icon size="lg" look="duotone" trigger="view" repeat={3} className="text-primary" />
          <span className="min-w-0 flex-1 basis-24 font-medium">{day}</span>
          <span className="min-w-0 flex-1 basis-24 text-muted-foreground">{words}</span>
          <span className="tabular-nums">
            {high}° <span className="text-muted-foreground">{low}°</span>
          </span>
        </li>
      ))}
    </ol>
  );
}
