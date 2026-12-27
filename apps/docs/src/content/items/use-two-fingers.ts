import type { UseTwoFingersOptions, UseTwoFingersReturn } from "glowyx-ui";
import type { Item } from "../item.ts";
import type { PropDocs } from "../types.ts";

const options: PropDocs<UseTwoFingersOptions> = {
  onStart: { type: "() => void", description: "Called when the second finger comes down." },
  onMove: {
    type: "(fingers: { scale, turned, x, y, dx, dy }) => void",
    required: true,
    description:
      "Called at most once for each frame the screen draws. `scale` is how far apart they are now, for 1 at the start. `turned` is in degrees and clockwise, also beyond half a turn. `x` and `y` are the place between them in the element, in px, and `dx` and `dy` how far it has gone.",
  },
  onEnd: {
    type: "() => void",
    description:
      "Called once for every `onStart`: when one of the two goes, when the browser scrolls instead, or when it is disabled. Not after unmounting.",
  },
  pan: {
    type: "boolean",
    default: "false",
    description: "Leaves one finger to the page, which scrolls with it.",
  },
  disabled: { type: "boolean", default: "false", description: "Leaves the element alone." },
};

const rows: PropDocs<UseTwoFingersReturn> = {
  fingerProps: {
    type: "{ onPointerDown, onPointerMove, onPointerUp, onPointerCancel, style }",
    description: "For the element round what is moved, not for what moves itself.",
  },
  active: { type: "boolean", description: "Whether two fingers are on it." },
};

export default {
  kind: "hook",
  id: "use-two-fingers",
  title: "useTwoFingers",
  description: "Follows two fingers on an element: how far apart, how far turned, and where.",
  category: "hooks",
  keywords: [
    "pinch",
    "pinch to zoom",
    "rotate gesture",
    "multi-touch",
    "touch gesture",
    "two finger",
    "scale",
  ],
  imports: ["Button", "useTwoFingers"],
  usageImports: [{ from: "react", names: ["useRef", "useState"] }],
  usage: `export function Picture({ src }: { src: string }) {
  const [size, setSize] = useState(1);
  const from = useRef(1);
  const { fingerProps } = useTwoFingers({
    pan: true,
    onStart: () => {
      from.current = size;
    },
    onMove: ({ scale }) => setSize(Math.min(4, Math.max(1, from.current * scale))),
  });

  return (
    <>
      <div {...fingerProps} className="overflow-hidden">
        <img src={src} alt="" style={{ scale: size }} />
      </div>
      <Button onClick={() => setSize(size === 1 ? 2 : 1)}>{size === 1 ? "Larger" : "Whole"}</Button>
    </>
  );
}`,
  clientUsage: true,
  examples: ["use-two-fingers-basic", "use-two-fingers-turn"],
  exampleTitles: {
    "use-two-fingers-basic": "Larger and smaller, with buttons too",
    "use-two-fingers-turn": "Move and turn a card",
  },
  notes: [
    {
      id: "ready-made",
      title: "For a map or a plan, use `usePanZoom`",
      text: "It has the wheel, the trackpad, keys and limits as well. Two fingers on a trackpad are no fingers for a browser but a wheel, and this hook doesn't hear them.",
    },
    {
      id: "outside",
      title: "On the frame, not on what moves",
      text: "Places are counted from the corner of the element with `fingerProps`. If that one moves or grows with the fingers, they run away from themselves.",
    },
    {
      id: "scroll",
      title: "Scrolling",
      text: "One finger doesn't scroll the page on the element, unless `pan` is on. Take it for whatever fills the width of a phone, or people are stuck there.",
    },
    {
      id: "scroll-first",
      title: "What the browser takes first",
      text: "With `pan` both fingers have to be down before the page scrolls. What has begun as a scroll stays one, and some browsers also scroll with two fingers that go the same way. `onEnd` is called then.",
    },
  ],
  signature: "useTwoFingers(options: UseTwoFingersOptions): UseTwoFingersReturn",
  parameters: {
    "options.onMove": options.onMove,
    "options.onStart": options.onStart,
    "options.onEnd": options.onEnd,
    "options.pan": options.pan,
    "options.disabled": options.disabled,
  },
  returns: {
    type: "UseTwoFingersReturn",
    description: "What the element needs, and whether two fingers are on it.",
    rows,
  },
  accessibility:
    "Many people can't do this, and nobody can with a mouse. Put buttons beside it that do the same.",
} as const satisfies Item;
