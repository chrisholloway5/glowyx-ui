import { AnimatedIcon, type IconPart } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type animatedIcon from "../content/items/animated-icon.ts";

const swing = [0, 14, -10, 6, -3, 0].map((angle) => ({
  rotate: `${angle}deg`,
  easing: "ease-in-out",
}));

const bell: IconPart[] = [
  {
    shape: "path",
    attrs: { d: "M6 9a6 6 0 0 1 12 0c0 6 2.5 7.5 2.5 7.5h-17S6 15 6 9z" },
    fill: true,
    motion: { keyframes: swing, duration: 700, origin: [12, 3] },
  },
  {
    shape: "path",
    attrs: { d: "M10 20.5a2.2 2.2 0 0 0 4 0" },
    motion: { keyframes: swing, duration: 700, delay: 60, origin: [12, 3] },
  },
];

export default function AnimatedIconVariant(props: CombinationOf<typeof animatedIcon>) {
  return <AnimatedIcon parts={bell} {...props} />;
}
