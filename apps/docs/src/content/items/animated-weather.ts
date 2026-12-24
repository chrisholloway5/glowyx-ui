import type { Item } from "../item.ts";
import { animatedIconRows } from "../shared/animated-icon-family.ts";
import { svgNote } from "../shared/state-icon.ts";

export default {
  kind: "icon",
  id: "animated-weather",
  title: "Animated Weather Icons",
  description: "Sun, moon, rain, snow, storm and wind, for forecasts and travel pages.",
  category: "icons",
  keywords: [
    "weather",
    "forecast",
    "sun",
    "moon",
    "cloud",
    "rain",
    "snow",
    "thunderstorm",
    "lightning",
    "wind",
    "fog",
    "temperature",
    "sunrise",
  ],
  imports: ["AnimatedRainIcon"],
  usage:
    'export function Today() {\n  return (\n    <p className="flex items-center gap-2">\n      <AnimatedRainIcon />\n      Rain until the evening, 9 °C\n    </p>\n  );\n}',
  examples: [
    "animated-weather-basic",
    "animated-weather-forecast",
    "animated-weather-now",
    "animated-weather-button",
  ],
  exampleTitles: {
    "animated-weather-forecast": "Five days that move",
    "animated-weather-now": "The weather now",
    "animated-weather-button": "In a link",
  },
  notes: [
    {
      id: "which",
      title: "The twelve icons",
      text: "`AnimatedSunIcon`, `AnimatedMoonIcon`, `AnimatedCloudIcon`, `AnimatedCloudSunIcon`, `AnimatedCloudMoonIcon`, `AnimatedRainIcon`, `AnimatedSnowIcon`, `AnimatedLightningIcon`, `AnimatedWindIcon`, `AnimatedFogIcon`, `AnimatedThermometerIcon` and `AnimatedSunriseIcon`. Each is an export of its own, and an app carries only those it imports.",
    },
    {
      id: "codes",
      title: "From a weather service's code",
      text: "Every service has codes of its own, so write down once which icon stands for which, with its words beside it.",
      code: 'const weather = {\n  clear: { Icon: AnimatedSunIcon, words: "Sunny" },\n  drizzle: { Icon: AnimatedRainIcon, words: "Light rain" },\n  thunder: { Icon: AnimatedLightningIcon, words: "Thunderstorm" },\n};\n\nconst { Icon, words } = weather[today.code];',
    },
    {
      id: "going-on",
      title: "One that goes on",
      text: 'A forecast that moves by itself has `trigger="view"`, `repeat` and `rest`. What moves for more than five seconds needs a way to stop it (WCAG 2.2.2): give `repeat` a small number, or put a button beside it that sets `speed` to 0. The drops and the sun\'s rays end where they began, so with `rest={0}` they go on without a seam.',
      code: '<AnimatedRainIcon trigger="view" repeat={4} rest={0} />',
    },
  ],
  props: [{ component: "Every icon", rows: animatedIconRows, inherits: svgNote }],
  variants: {
    axes: {
      icon: [
        "sun",
        "moon",
        "cloud",
        "cloud-sun",
        "cloud-moon",
        "rain",
        "snow",
        "lightning",
        "wind",
        "fog",
        "thermometer",
        "sunrise",
      ],
      size: ["sm", "md", "lg"],
      weight: ["light", "regular", "bold"],
      look: ["line", "duotone"],
    },
    except: [
      {
        when: { icon: ["wind", "fog"], look: ["duotone"] },
        why: "They are made of open lines and have no closed shape to tint.",
      },
    ],
  },
  accessibility:
    "Hidden from screen readers, so write the weather in words beside it. Give it a label only where it stands alone. The bolt goes and comes back once in 1.2 seconds and is never white: fast flashes can bring on seizures (WCAG 2.3.1), so don't speed it up.",
  motion:
    "At rest each is a complete drawing. When it plays, the sun turns on by one ray, drops and flakes fall and new ones follow, the bolt strikes, the wind runs through and the column rises and falls. It takes 0.7 to 1.8 seconds, by the browser's own animations. With reduced motion it stands still.",
  size: {
    limit: 1_700,
    why: "It is twelve drawings with their movements. An app carries only those it imports.",
  },
} as const satisfies Item;
