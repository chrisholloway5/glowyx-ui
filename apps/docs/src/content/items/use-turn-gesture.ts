import type { UseTurnGestureOptions, UseTurnGestureReturn } from "glowyx-ui";
import type { Item } from "../item.ts";
import type { PropDocs } from "../types.ts";

const options: PropDocs<UseTurnGestureOptions> = {
  onStart: {
    type: "() => void",
    description: "Called when a press begins, before the first `onTurn`.",
  },
  onTurn: {
    type: "(turn: { angle: number; turned: number }) => void",
    required: true,
    description:
      "Called where the press is and wherever it goes, but not close to the middle. `angle` is where the pointer is, 0 at the top and clockwise. `turned` is how far it has gone since the press, also beyond a full turn, and below 0 the other way.",
  },
  onEnd: {
    type: "(end: { turned: number; canceled: boolean }) => void",
    description:
      "Called once for every `onStart`. `canceled` is true when it was broken off: by Escape, by the browser, or because it was disabled or has gone. Put back the value from before then.",
  },
  disabled: { type: "boolean", default: "false", description: "Leaves the element alone." },
};

const rows: PropDocs<UseTurnGestureReturn> = {
  turnProps: {
    type: "{ onPointerDown, onMouseDown, style }",
    description: "For the element that is turned. Its middle is the axis.",
  },
  turning: { type: "boolean", description: "Whether it is being turned." },
};

export default {
  kind: "hook",
  id: "use-turn-gesture",
  title: "useTurnGesture",
  description: "Follows a finger or a mouse round a middle, for knobs, dials and wheels.",
  category: "hooks",
  keywords: ["rotate", "knob", "dial", "rotary", "jog wheel", "angle", "turn with finger"],
  imports: ["useTurnGesture"],
  usageImports: [{ from: "react", names: ["useRef", "useState"] }],
  usage: `export function Picture({ src }: { src: string }) {
  const [angle, setAngle] = useState(0);
  const from = useRef(0);
  const { turnProps } = useTurnGesture({
    onStart: () => {
      from.current = angle;
    },
    onTurn: ({ turned }) => setAngle(from.current + turned),
    onEnd: ({ canceled }) => {
      if (canceled) setAngle(from.current);
    },
  });

  return (
    <div {...turnProps} className="w-fit">
      <img src={src} alt="" style={{ rotate: \`\${angle}deg\` }} />
    </div>
  );
}`,
  clientUsage: true,
  examples: ["use-turn-gesture-basic", "use-turn-gesture-volume"],
  exampleTitles: {
    "use-turn-gesture-basic": "Turn a drawing, and buttons for it",
    "use-turn-gesture-volume": "A knob with keys",
  },
  notes: [
    {
      id: "ready-made",
      title: "For an angle, use Angle Slider",
      text: "It is a finished dial with keys, a value for forms and marks. This hook is for a control of your own: a jog wheel, a combination lock, a picture that is turned.",
    },
    {
      id: "from",
      title: "Count from the value at the press",
      text: "Keep the value in `onStart` and add `turned` to it, so that nothing jumps when somebody takes hold. `angle` alone is for a clock hand that points at the finger.",
    },
    {
      id: "middle",
      title: "The middle",
      text: "It turns about the middle of the element that has `turnProps`, so let that one be no wider than what is turned: `w-fit` in the code above.",
    },
    {
      id: "limits",
      title: "Limits are yours",
      text: "`turned` goes on beyond them. Cut the value that you make of it, as the knob does.",
    },
  ],
  signature: "useTurnGesture(options: UseTurnGestureOptions): UseTurnGestureReturn",
  parameters: {
    "options.onTurn": options.onTurn,
    "options.onStart": options.onStart,
    "options.onEnd": options.onEnd,
    "options.disabled": options.disabled,
  },
  returns: {
    type: "UseTurnGestureReturn",
    description: "What the element needs, and whether it is being turned.",
    rows,
  },
  accessibility:
    'Not everybody can turn something with a finger. Give a control `role="slider"`, a value, arrow keys, Home and End, or put buttons beside it.',
} as const satisfies Item;
