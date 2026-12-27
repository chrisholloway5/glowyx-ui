import type { UseSpringOptions } from "glowyx-ui";
import type { Item } from "../item.ts";
import type { PropDocs } from "../types.ts";

const options: PropDocs<UseSpringOptions> = {
  rate: {
    type: "number",
    default: "20",
    description:
      "How fast it is, in radians a second: with 20 it has 5% left to go after a quarter of a second.",
    range: [1, 100, 1],
  },
  damping: {
    type: "number",
    default: "1",
    description:
      "1 comes to rest without passing the target, less springs past it, more is slower. Never 0: it would swing for ever.",
    range: [0.1, 2, 0.1],
  },
  near: {
    type: "number",
    default: "0.1",
    description:
      "How near the target counts as there. The defaults are for px: an opacity or a scale needs a smaller number.",
    range: [0.001, 10, 0.001],
  },
  slow: {
    type: "number",
    default: "2",
    description: "How slow counts as still, a second.",
    range: [0.1, 50, 0.1],
  },
  onFrame: {
    type: "(value: number) => void",
    description:
      "Takes each number and writes it into a style, without a render. The first one comes before the first paint. The hook then gives the target.",
  },
};

export default {
  kind: "hook",
  id: "use-spring",
  title: "useSpring",
  description: "A number that goes to its target on a spring, and keeps its speed on the way.",
  category: "hooks",
  keywords: ["animation", "physics", "bounce", "follow", "smooth", "motion", "animated number"],
  imports: ["useSpring"],
  usage: `export function Needle({ degrees }: { degrees: number }) {
  const shown = useSpring(degrees, { damping: 0.5 });

  return (
    <span
      aria-hidden="true"
      className="block h-16 w-0.5 origin-bottom bg-primary"
      style={{ transform: \`rotate(\${shown}deg)\` }}
    />
  );
}`,
  clientUsage: true,
  examples: ["use-spring-basic", "use-spring-pointer"],
  exampleTitles: {
    "use-spring-basic": "A marker behind the chosen button",
    "use-spring-pointer": "A ball that goes where you press",
  },
  notes: [
    {
      id: "or",
      title: "This one or useTween",
      text: "Take this hook for things that people move or change their mind about: a new target on the way takes over place and speed. Take `useTween` for a way that has to end after a certain time, and CSS transitions where the two ends are known.",
    },
    {
      id: "by-hand",
      title: "Without a render for each frame",
      text: "The component renders at each frame while the number moves. For something large, or for many at once, take the number in `onFrame` and write it into the style yourself.",
      code: 'useSpring(share, { onFrame: (value) => bar.current?.style.setProperty("width", value + "%") });',
    },
    {
      id: "units",
      title: "Small numbers",
      text: "`near` and `slow` say when it is over, and their defaults are for px and percent. For an opacity or a scale take `near: 0.001` and `slow: 0.01`, or it stops too early.",
    },
  ],
  signature: "useSpring(target: number, options?: UseSpringOptions): number",
  parameters: {
    target: {
      type: "number",
      description:
        "Where it goes. The first render stands on it. `NaN` and `Infinity` leave it where it is.",
    },
    "options.rate": options.rate,
    "options.damping": options.damping,
    "options.near": options.near,
    "options.slow": options.slow,
    "options.onFrame": options.onFrame,
  },
  returns: {
    type: "number",
    description:
      "Where it is now, and at the end exactly the target. With `onFrame` always the target.",
  },
  accessibility:
    "Where the number itself is read, hide the one that moves with `aria-hidden` and give the target in `sr-only`.",
  motion: "With reduced motion it is on the target at once.",
} as const satisfies Item;
