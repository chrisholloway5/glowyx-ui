import { AnimatedIcon, AnimatedIconDefaults, Button, type IconPart } from "glowyx-ui";

const turnOnce = [{ rotate: "0deg" }, { rotate: "90deg" }];

const home: IconPart[] = [
  { shape: "path", attrs: { d: "M5 10v9a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-9" }, fill: true },
  {
    shape: "path",
    attrs: { d: "m3 11 9-8 9 8" },
    motion: {
      keyframes: [
        { translate: "0px 0px" },
        { translate: "0px -1.5px", offset: 0.4 },
        { translate: "0px 0px" },
      ],
      duration: 450,
      easing: "ease-in-out",
    },
  },
];

const apps: IconPart[] = [
  { x: 3, y: 3 },
  { x: 14, y: 3 },
  { x: 14, y: 14 },
  { x: 3, y: 14 },
].map(({ x, y }, index) => ({
  shape: "rect",
  attrs: { x, y, width: 7, height: 7, rx: 1.5 },
  fill: true,
  motion: {
    keyframes: turnOnce,
    duration: 350,
    delay: index * 50,
    easing: "ease-in-out",
    origin: [x + 3.5, y + 3.5],
  },
}));

const help: IconPart[] = [
  { shape: "circle", attrs: { cx: 12, cy: 12, r: 9 }, fill: true },
  {
    shape: "path",
    attrs: { d: "M9.3 9.5a2.7 2.7 0 0 1 5.3.6c0 1.7-2.6 2.2-2.6 3.7M12 16.8v.01" },
    motion: {
      keyframes: [{ scale: "1" }, { scale: "1.15", offset: 0.4 }, { scale: "1" }],
      duration: 400,
      easing: "ease-in-out",
      origin: [12, 12],
    },
  },
];

const places = [
  { name: "Home", icon: home },
  { name: "Apps", icon: apps },
  { name: "Help", icon: help },
];

export default function AnimatedIconDefaultsExample() {
  return (
    <AnimatedIconDefaults look="duotone" weight="light">
      <div className="flex flex-wrap gap-2">
        {places.map(({ name, icon }) => (
          <Button key={name} variant="ghost">
            <AnimatedIcon parts={icon} />
            {name}
          </Button>
        ))}
      </div>
    </AnimatedIconDefaults>
  );
}
