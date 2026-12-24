import type { AnimatedIconDefaultsProps, AnimatedIconOwnProps, IconPart } from "glowyx-ui";
import type { Item } from "../item.ts";
import { stateIconRows, svgNote } from "../shared/state-icon.ts";
import type { PropDocs } from "../types.ts";

const own: PropDocs<AnimatedIconOwnProps> = {
  parts: {
    type: "readonly IconPart[]",
    description:
      "Required. The drawing, and how its parts move. Keep it in a constant outside your component.",
  },
  size: stateIconRows.size,
  weight: stateIconRows.weight,
  look: {
    type: '"line" | "duotone"',
    default: '"line"',
    description:
      "duotone tints the closed shapes with 18% of the icon's colour. A drawing without any stays as it is.",
  },
  trigger: {
    type: '"hover" | "view" | "none"',
    default: '"hover"',
    description:
      "What plays it: a pointer or the keyboard's focus on the button around it, coming on screen for the first time, or only playKey and actionsRef.",
  },
  repeat: {
    type: 'number | "infinite"',
    default: "1",
    description:
      "How many times it plays in a row. infinite goes on while the pointer or the focus stays, and without one of them until stop(). Off screen and in a hidden tab it rests.",
  },
  rest: { type: "number", default: "0.6", description: "Seconds between two repetitions." },
  speed: {
    type: "number",
    default: "1",
    description: "2 plays twice as fast. 0 plays nothing.",
  },
  playKey: {
    type: "unknown",
    description:
      "Plays the icon each time this value changes, such as a count of messages. Not when the page opens.",
  },
  actionsRef: {
    type: "Ref<{ play: () => void; stop: () => void }>",
    description:
      "Receives two functions to play the icon from your own code. stop() lets the movement under way end.",
  },
  label: stateIconRows.label,
  mirror: {
    type: "boolean",
    default: "false",
    description:
      "Turns the drawing round in right-to-left text. For an arrow that points along it.",
  },
};

const part: PropDocs<IconPart> = {
  shape: { type: '"path" | "circle" | "rect" | "line"', description: "The element to draw." },
  attrs: {
    type: "Record<string, string | number>",
    description: "Its attributes as React names them, in units of the grid of 24 by 24.",
  },
  fill: { type: "boolean", description: "Marks a closed shape, which duotone tints." },
  motion: {
    type: "IconMotion",
    description:
      "keyframes, duration and delay in milliseconds, easing, and origin: the point it turns or grows around, as [x, y] on the grid.",
  },
};

const defaults: PropDocs<AnimatedIconDefaultsProps> = {
  size: { type: own.size.type, description: "As on the icon. A Button's own size still wins." },
  weight: { type: own.weight.type, description: "As on the icon." },
  look: { type: own.look.type, description: "As on the icon." },
  trigger: { type: own.trigger.type, description: "As on the icon." },
  speed: { type: own.speed.type, description: "As on the icon." },
  children: { type: "ReactNode", description: "The part of the page it is for." },
};

export default {
  kind: "icon",
  id: "animated-icon",
  title: "Animated Icon",
  description: "The base of every animated icon, and a way to bring your own drawing to life.",
  category: "icons",
  keywords: [
    "moving icon",
    "icon animation",
    "hover icon",
    "svg animation",
    "duotone icon",
    "ringing bell",
    "custom icon",
  ],
  imports: ["AnimatedIcon"],
  usage: `export function AddIcon() {
  return (
    <AnimatedIcon
      parts={[
        { shape: "line", attrs: { x1: 5, y1: 12, x2: 19, y2: 12 } },
        {
          shape: "line",
          attrs: { x1: 12, y1: 5, x2: 12, y2: 19 },
          motion: {
            keyframes: [{ rotate: "0deg" }, { rotate: "180deg" }],
            duration: 400,
            easing: "ease-in-out",
            origin: [12, 12],
          },
        },
      ]}
    />
  );
}`,
  examples: [
    "animated-icon-basic",
    "animated-icon-in-a-button",
    "animated-icon-on-change",
    "animated-icon-until-stopped",
    "animated-icon-own-drawing",
    "animated-icon-defaults",
  ],
  exampleTitles: {
    "animated-icon-on-change": "When a number changes",
    "animated-icon-until-stopped": "Until somebody answers",
    "animated-icon-defaults": "One look for a whole page",
  },
  notes: [
    {
      id: "what-plays-it",
      title: "What plays it",
      text: "The icon listens to the nearest thing around it that can be pressed: a link, a button, a label, a menu item, an option, a tab, a radio button or a checkbox. So it moves wherever the pointer is on that, and when the keyboard's focus gets there. For another box, such as a card, set `data-icon-trigger` on it. With nothing of the kind around it, the icon listens to itself.",
      code: "<article data-icon-trigger>\n  <AnimatedIcon parts={bell} />\n  <h3>Alerts</h3>\n</article>",
    },
    {
      id: "own-drawing",
      title: "A drawing of your own",
      text: "Draw on 24 by 24 units and leave 2 of them clear at each edge. The keyframes are those of the browser's `element.animate`. Begin and end at the resting drawing, or the icon jumps. Move parts by `translate`, `rotate` and `scale`, whose px are units of the grid: `transform` would take the place of a `transform` in `attrs`. Short movements look best: 300 to 700 ms, 3 units, 30 degrees.",
      code: 'motion: {\n  keyframes: [{ rotate: "0deg" }, { rotate: "18deg", offset: 0.4 }, { rotate: "0deg" }],\n  duration: 500,\n  origin: [20, 6],\n}',
    },
    {
      id: "repeating",
      title: "One that goes on and on",
      text: 'What moves by itself for more than five seconds needs a way to stop it (WCAG 2.2.2). Give `repeat` a number, or put a button beside the icon that calls `stop()`. An icon that starts by itself has `trigger="view"`.',
    },
    {
      id: "state",
      title: "An icon that shows a state",
      text: "This one always comes back to the drawing it began with. For a menu that turns into a cross, or a copy symbol that turns into a tick, take the icons made for that, or `IconSwap` for any two of your own.",
    },
  ],
  props: [
    { component: "AnimatedIcon", rows: own, inherits: svgNote },
    { component: "IconPart", rows: part },
    { component: "AnimatedIconDefaults", rows: defaults },
  ],
  variants: {
    axes: {
      size: ["sm", "md", "lg"],
      weight: ["light", "regular", "bold"],
      look: ["line", "duotone"],
    },
  },
  accessibility:
    "Hidden from screen readers, since the word beside it or the button's name says it all. Give it a label only where it stands alone and means something. It takes no focus of its own. A movement tells nobody that something has changed, so say that in words too.",
  motion:
    "Nothing moves until it is asked to. The browser's own animations then play it, without an animation library, and are gone when it ends. A movement that has begun goes on to its end when the pointer leaves, so nothing jumps. With reduced motion the icon stands still, also when that is switched on in the middle.",
} as const satisfies Item;
