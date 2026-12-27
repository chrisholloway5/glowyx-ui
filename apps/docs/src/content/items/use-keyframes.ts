import type { UseKeyframesOptions, UseKeyframesReturn } from "glowyx-ui";
import type { Item } from "../item.ts";
import type { PropDocs } from "../types.ts";

const options: PropDocs<UseKeyframesOptions> = {
  duration: {
    type: "number",
    default: "300",
    description: "How long a movement takes, in milliseconds.",
  },
  easing: {
    type: "string",
    default: '"ease-out"',
    description: "Its easing, as CSS writes it.",
  },
  overlap: {
    type: '"replace" | "ignore"',
    default: '"replace"',
    description:
      'What `play` does while one is going: `"replace"` stops that one, `"ignore"` lets it be and skips the new one.',
  },
};

const returned: PropDocs<UseKeyframesReturn> = {
  play: {
    type: "(keyframes: Keyframe[] | PropertyIndexedKeyframes, options?: KeyframeAnimationOptions) => Promise<KeyframesResult>",
    description:
      'Plays a movement and tells how it ended: `"finished"`, `"canceled"` or `"skipped"`. Its own options go before those of the hook. It rejects only when the browser can\'t read the keyframes.',
  },
  cancel: {
    type: "() => void",
    description: "Stops the movement that is going: the element is as CSS has it again.",
  },
  playing: { type: "boolean", description: "Whether a movement is going." },
};

export default {
  kind: "hook",
  id: "use-keyframes",
  title: "useKeyframes",
  description: "Plays a short movement when something happens, such as a shake or a flash.",
  category: "hooks",
  keywords: [
    "shake animation",
    "flash row",
    "highlight change",
    "element.animate",
    "web animations api",
    "wrong password shake",
    "one-off animation",
  ],
  imports: ["Button", "useKeyframes"],
  usageImports: [{ from: "react", names: ["useRef"] }],
  usage: `const shake = [0, -8, 8, -5, 5, 0].map((x) => ({ transform: \`translateX(\${x}px)\` }));

export function Code({ isRight }: { isRight: (code: string) => boolean }) {
  const field = useRef<HTMLInputElement>(null);
  const { play } = useKeyframes(field, { duration: 400 });

  return (
    <>
      <input ref={field} aria-label="Code" />
      <Button
        onClick={() => {
          if (!isRight(field.current?.value ?? "")) void play(shake);
        }}
      >
        Check
      </Button>
    </>
  );
}`,
  clientUsage: true,
  examples: ["use-keyframes-basic", "use-keyframes-row"],
  exampleTitles: {
    "use-keyframes-basic": "A shake after a wrong code",
    "use-keyframes-row": "A flash of the row that changed",
  },
  notes: [
    {
      id: "again",
      title: "Again and again",
      text: "A class with a CSS animation plays once, and a second time only after it was taken off and put back. This plays at every call, also of the same movement twice in a row, and tells when it is over: `await play(…)` before you take a row out of a list.",
    },
    {
      id: "fill",
      title: "An end that stays",
      text: 'Afterwards the element is as CSS has it. With `fill: "forwards"` it keeps the look of the end: that is written into its style and the animation let go, because one that is kept would go before all your CSS from then on.',
    },
    {
      id: "one",
      title: "One element, one movement",
      text: "In a list, give each row a component with a hook of its own.",
    },
  ],
  signature:
    "useKeyframes(ref: RefObject<Element | null>, options?: UseKeyframesOptions): UseKeyframesReturn",
  parameters: {
    ref: { type: "RefObject<Element | null>", description: "The element to move." },
    ...options,
  },
  returns: {
    type: "UseKeyframesReturn",
    description: "The functions are the same in every render.",
    rows: returned,
  },
  accessibility:
    "A movement says nothing to people who can't see it, and those with reduced motion don't get it: say what happened in words too, in a status region or beside the field.",
  motion:
    'With reduced motion, and in a `MotionScope` that is paused, nothing moves and `play` gives `"skipped"`. With a `fill` that keeps the end, the end is there at once. Switched off in the middle, a movement goes on to its end at once.',
} as const satisfies Item;
