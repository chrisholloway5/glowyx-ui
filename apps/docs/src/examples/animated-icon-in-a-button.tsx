import { AnimatedIcon, Button, type IconPart } from "glowyx-ui";

const send: IconPart[] = [
  {
    shape: "path",
    attrs: { d: "M20.5 3.5 3 10l7 4 4 7z" },
    fill: true,
    motion: {
      keyframes: [
        { translate: "0px 0px" },
        { translate: "2px -2px", offset: 0.4 },
        { translate: "0px 0px" },
      ],
      duration: 500,
      easing: "ease-in-out",
    },
  },
  {
    shape: "path",
    attrs: { d: "m10 14 4-4" },
    motion: {
      keyframes: [
        { translate: "0px 0px" },
        { translate: "2px -2px", offset: 0.4 },
        { translate: "0px 0px" },
      ],
      duration: 500,
      easing: "ease-in-out",
    },
  },
];

const bin: IconPart[] = [
  { shape: "path", attrs: { d: "M5.5 9 6.5 19a2 2 0 0 0 2 2h7a2 2 0 0 0 2-2l1-10z" }, fill: true },
  {
    shape: "path",
    attrs: { d: "M4 6h16M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2" },
    motion: {
      keyframes: [{ rotate: "0deg" }, { rotate: "18deg", offset: 0.4 }, { rotate: "0deg" }],
      duration: 500,
      easing: "ease-in-out",
      origin: [20, 6],
    },
  },
];

export default function AnimatedIconInAButton() {
  return (
    <div className="flex flex-wrap items-center gap-3">
      <Button>
        <AnimatedIcon parts={send} />
        Send invitation
      </Button>
      <Button variant="outline">
        <AnimatedIcon parts={bin} />
        Delete draft
      </Button>
      <Button variant="ghost" disabled>
        <AnimatedIcon parts={bin} />
        Delete all
      </Button>
    </div>
  );
}
