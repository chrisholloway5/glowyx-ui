import { AnimatedIcon, type IconMotion, type IconPart } from "glowyx-ui";

// It begins and ends at the resting drawing, or the icon would jump.
const rise: IconMotion = {
  duration: 700,
  easing: "ease-in-out",
  keyframes: [
    { translate: "0px 0px", opacity: 1 },
    { translate: "0px -2px", opacity: 0, offset: 0.5 },
    { translate: "0px 1px", opacity: 0, offset: 0.55 },
    { translate: "0px 0px", opacity: 1 },
  ],
};

const coffee: IconPart[] = [
  // `fill` says that the shape is closed, so that duotone may tint it.
  { shape: "path", attrs: { d: "M4 10h13v7a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4z" }, fill: true },
  { shape: "path", attrs: { d: "M17 11.5h1a2.5 2.5 0 0 1 0 5h-1" } },
  { shape: "path", attrs: { d: "M8 7c-1.2-1.2 1.2-2.3 0-3.5" }, motion: rise },
  { shape: "path", attrs: { d: "M13 7c-1.2-1.2 1.2-2.3 0-3.5" }, motion: { ...rise, delay: 100 } },
];

export default function AnimatedIconOwnDrawing() {
  return (
    <div className="flex flex-wrap items-center gap-8">
      <AnimatedIcon parts={coffee} size={56} />
      <AnimatedIcon parts={coffee} size={56} look="duotone" className="text-primary" />
    </div>
  );
}
