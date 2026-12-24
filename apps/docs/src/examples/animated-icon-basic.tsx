import { AnimatedIcon, type IconPart } from "glowyx-ui";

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

const envelope: IconPart[] = [
  { shape: "rect", attrs: { x: 3, y: 5, width: 18, height: 14, rx: 2 }, fill: true },
  {
    shape: "path",
    attrs: { d: "m3.5 7 8.5 6 8.5-6" },
    motion: {
      keyframes: [{ scale: "1" }, { scale: "1 0.55", offset: 0.4 }, { scale: "1" }],
      duration: 500,
      easing: "ease-in-out",
      origin: [12, 7],
    },
  },
];

const download: IconPart[] = [
  {
    shape: "path",
    attrs: { d: "M12 3v11M7.5 9.5 12 14l4.5-4.5" },
    motion: {
      keyframes: [
        { translate: "0px 0px" },
        { translate: "0px 2.5px", offset: 0.4 },
        { translate: "0px 0px" },
      ],
      duration: 500,
      easing: "ease-in-out",
    },
  },
  { shape: "path", attrs: { d: "M3 16v3a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-3" } },
];

const clock: IconPart[] = [
  { shape: "circle", attrs: { cx: 12, cy: 12, r: 9 }, fill: true },
  {
    shape: "line",
    attrs: { x1: 12, y1: 12, x2: 12, y2: 6.5 },
    motion: {
      keyframes: [{ rotate: "0deg" }, { rotate: "360deg" }],
      duration: 700,
      easing: "ease-in-out",
      origin: [12, 12],
    },
  },
  { shape: "line", attrs: { x1: 12, y1: 12, x2: 15.5, y2: 14 } },
];

export default function AnimatedIconBasic() {
  return (
    <div className="flex flex-wrap items-center gap-8">
      <AnimatedIcon parts={bell} size={40} />
      <AnimatedIcon parts={envelope} size={40} />
      <AnimatedIcon parts={download} size={40} />
      <AnimatedIcon parts={clock} size={40} />
    </div>
  );
}
