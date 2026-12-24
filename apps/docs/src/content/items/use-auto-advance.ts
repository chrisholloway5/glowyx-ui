import type { UseAutoAdvanceOptions, UseAutoAdvanceReturn } from "glowyx-ui";
import type { Item } from "../item.ts";
import type { PropDocs } from "../types.ts";

const options: PropDocs<UseAutoAdvanceOptions> = {
  count: { type: "number", description: "How many panels there are." },
  value: {
    type: "number",
    description:
      "The place of the panel that shows, counted from 0. You keep it. When count shrinks below it, onValueChange is called with the last panel.",
  },
  onValueChange: {
    type: "(value: number) => void",
    description:
      "Called with the place of the next panel when the time is up. If you don't take the change, it asks again after another interval.",
  },
  ref: {
    type: "RefObject<Element | null>",
    description:
      "The region that holds the panels, their tabs and the pause button. The panels wait while the pointer or the focus is in it, and while less than half of it is in view.",
  },
  interval: {
    type: "number",
    default: "6000",
    description: "How long each panel stays, in milliseconds.",
  },
  enabled: {
    type: "boolean",
    default: "true",
    description: "Whether the panels may change by themselves at all.",
  },
};

const rows: PropDocs<UseAutoAdvanceReturn> = {
  playing: {
    type: "boolean",
    description:
      "Whether the panels change by themselves. It stays true while they only wait, for the pointer to leave, say.",
  },
  canPlay: {
    type: "boolean",
    description:
      "Whether there is anything to pause, so whether to draw the button. false on a server, with reduced motion, with fewer than two panels, and without enabled.",
  },
  toggle: {
    type: "() => void",
    description: "Stops, or starts another round. For the pause button.",
  },
  stop: {
    type: "() => void",
    description: "Stops until toggle is called. Call it when somebody chooses a panel.",
  },
  progress: {
    type: '{ key: number; style: { animationDuration: string; animationPlayState: "running" | "paused" } }',
    description:
      "For the element that shows the time. The key changes whenever the time starts anew, and the style makes your CSS animation as long as the interval and holds it while the panels wait.",
  },
};

export default {
  kind: "hook",
  id: "use-auto-advance",
  title: "useAutoAdvance",
  description: "Moves through a few panels by itself, and stops the moment somebody takes over.",
  category: "hooks",
  keywords: [
    "autoplay",
    "auto rotate",
    "carousel",
    "slideshow",
    "rotating tabs",
    "slider",
    "timer",
  ],
  imports: ["Button", "useAutoAdvance"],
  usageImports: [{ from: "react", names: ["useRef", "useState"] }],
  usage: `const tips = ["Water in the morning.", "Turn the pots each week.", "Pick them ripe."];

export function Tips() {
  const region = useRef<HTMLElement>(null);
  const [value, setValue] = useState(0);
  const { playing, canPlay, toggle } = useAutoAdvance({
    ref: region,
    count: tips.length,
    value,
    onValueChange: setValue,
  });

  return (
    <section ref={region} aria-label="Tips">
      {canPlay && (
        <Button onClick={toggle}>{playing ? "Stop changing" : "Start changing"}</Button>
      )}
      <p>{tips[value]}</p>
    </section>
  );
}`,
  clientUsage: true,
  examples: ["use-auto-advance-tabs", "use-auto-advance-steps", "use-auto-advance-carousel"],
  exampleTitles: {
    "use-auto-advance-tabs": "Tabs with a line that shows the time",
    "use-auto-advance-steps": "A list of steps",
    "use-auto-advance-carousel": "One panel at a time",
  },
  notes: [
    {
      id: "when-it-waits",
      title: "When it waits",
      text: "The panels wait while the pointer is over the region, while the focus is inside it, while less than half of it is in view, in a hidden tab, and while a Motion Scope around it is paused. Afterwards the panel that shows gets its full time again. The button that started it doesn't make it wait, or pressing it would seem to do nothing.",
    },
    {
      id: "when-it-stops",
      title: "When it stops",
      text: "After one round it stops on the panel it began with, so nothing moves for ever. It also stops when you call `stop`. The hook can't tell a choice from another change of `value`, so call `stop` in the handler of every tab, arrow or swipe. Only `toggle` starts it again.",
      code: "<Tabs\n  value={value}\n  onValueChange={(next: number) => {\n    stop();\n    setValue(next);\n  }}\n>",
    },
    {
      id: "time",
      title: "Show the time",
      text: "Give an element `progress.key`, `progress.style` and an animation of your own that runs once. The browser moves it, and React renders nothing in between. Pass the key by itself: React warns about a key inside a spread object. Draw the element only while `playing`.",
      code: '{playing && <span key={progress.key} style={progress.style} className="time" aria-hidden="true" />}',
    },
    {
      id: "height",
      title: "Panels of one height",
      text: "What stands below moves with every change if the panels differ in height. Give them a `min-height` that holds the longest one on a phone.",
    },
  ],
  signature: "useAutoAdvance(options: UseAutoAdvanceOptions): UseAutoAdvanceReturn",
  parameters: {
    "options.count": options.count,
    "options.value": options.value,
    "options.onValueChange": options.onValueChange,
    "options.ref": options.ref,
    "options.interval": options.interval,
    "options.enabled": options.enabled,
  },
  returns: {
    type: "UseAutoAdvanceReturn",
    description:
      "Whether it plays, the ways to change that, and what an element needs to show the time.",
    rows,
  },
  accessibility:
    'What changes by itself needs a visible way to stop it (WCAG 2.2.2). Make the button the first stop of the region, and let its name say what a press does: "Stop changing" or "Start changing", without `aria-pressed`. The panels of tabs are never live regions, or each arrow key would read a whole panel aloud. A carousel has `aria-live="off"` while `playing`, and `"polite"` otherwise. With reduced motion nothing changes by itself and there is no button; the setting is followed while the page is open.',
} as const satisfies Item;
