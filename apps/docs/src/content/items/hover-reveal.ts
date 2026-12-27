import type { HoverRevealContentOwnProps, HoverRevealOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const hoverRevealProps: PropDocs<HoverRevealOwnProps> = {
  from: {
    type: '"bottom" | "start" | "end" | "top" | "fade" | "pointer"',
    default: '"bottom"',
    description:
      "Where the content comes in from. pointer is the edge the pointer came in by, and the content goes out by the one it leaves by.",
  },
  cover: {
    type: '"part" | "full"',
    default: '"part"',
    description: "Whether the content lies on a part of the picture or on all of it.",
  },
  zoom: {
    type: "number",
    default: "1.04",
    description: "How much larger the picture gets meanwhile, from 1 (not at all) to 2.",
  },
  open: { type: "boolean", description: "Whether the content shows, when you hold that yourself." },
  defaultOpen: {
    type: "boolean",
    default: "false",
    description: "Whether the content shows at first.",
  },
  onOpenChange: {
    type: "(open: boolean, details: { reason, event }) => void",
    description:
      'Runs when it opens or closes. The reason is "hover", "focus", "press", "outside-press" or "escape-key".',
  },
  touch: {
    type: '"shown" | "tap"',
    default: '"shown"',
    description:
      "On a device that can't hover, the content is simply there, or a small button brings it. The keyboard reaches that button on every device.",
  },
  label: {
    type: "string",
    default: '"Details"',
    description:
      "The accessible name of that button, and of text without an aside that has to scroll. Name the card in it: About Low tide.",
  },
};

const contentProps: PropDocs<HoverRevealContentOwnProps> = {
  aside: {
    type: "ReactNode",
    description: "A line that is always there, such as the title. The rest unfolds beneath it.",
  },
};

export default {
  kind: "effect",
  id: "hover-reveal",
  title: "Hover Reveal",
  description: "A picture or card that uncovers more when pointed at, focused or tapped.",
  category: "interactive-effects",
  keywords: [
    "hover card",
    "image overlay",
    "hover overlay",
    "caption on hover",
    "direction aware hover",
    "team card",
    "image zoom",
  ],
  size: {
    limit: 3800,
    why: "Three parts that answer to a pointer, the keyboard and a finger: six ways in, a line that stays, a layout for paper, and text that scrolls by keyboard.",
  },
  imports: ["HoverReveal", "HoverRevealContent", "HoverRevealMedia"],
  usage:
    'export function Project() {\n  return (\n    <HoverReveal>\n      <HoverRevealMedia>\n        <img src="/boathouse.jpg" alt="A red boathouse on a lake" />\n      </HoverRevealMedia>\n      <HoverRevealContent aside={<h3>Boathouse</h3>}>\n        <p>The old frame stayed. The glass is new.</p>\n      </HoverRevealContent>\n    </HoverReveal>\n  );\n}',
  notes: [
    {
      id: "size",
      title: "Size and picture",
      text: "The frame is as wide as its place and has the proportions 4 to 3. A class changes that: `aspect-square`, or a height. The picture fills it and is cut to fit. Without a picture the frame is a quiet grey. A frame that is too small for its `aside` and two lines more gets higher, so that nothing is cut off beside a second card on a phone.",
    },
    {
      id: "always",
      title: "What nobody should miss",
      text: "Put a name or a price in `aside`, which is there all the time. The rest is an extra: people on a phone see it from the start, but with a mouse they have to find it.",
    },
    {
      id: "keyboard",
      title: "Content without a link",
      text: 'A link or a button in the content brings it in when it gets the focus. Text under an `aside` is a stop of the Tab key itself. For text without an `aside`, give the card `touch="tap"`: its button is there for the keyboard on every device, and stays out of sight with a mouse.',
    },
    {
      id: "link",
      title: "The whole card as a link",
      text: 'Pass the link as `render`. The first tap follows it, so `touch="tap"` does nothing there and says so in development. Use `span` in place of `p` and headings if your link allows only text, and put no other link inside.',
      code: '<HoverReveal render={<a href="/walks/terraces" />}>…</HoverReveal>',
    },
  ],
  examples: [
    "hover-reveal-project",
    "hover-reveal-team",
    "hover-reveal-pointer",
    "hover-reveal-link",
  ],
  picture: { example: "hover-reveal-team", hover: "Tomasz Wolny" },
  props: [
    { component: "HoverReveal", rows: hoverRevealProps, inherits: renderNote("div") },
    { component: "HoverRevealContent", rows: contentProps, inherits: renderNote("div") },
  ],
  // touch shows only on a device that can't hover, and is in an example.
  variants: {
    axes: {
      from: ["bottom", "start", "end", "top", "fade", "pointer"],
      cover: ["part", "full"],
      state: ["rest", "open"],
    },
    except: [
      {
        when: { from: ["start", "end", "top", "fade", "pointer"], state: ["rest"] },
        why: "At rest they all look alike.",
      },
    ],
  },
  keyboard: [
    {
      keys: "Tab",
      action:
        "A link or button in the content brings it in when it gets the focus. So does text under an aside.",
    },
    {
      keys: "Enter, Space",
      action: 'On the button of touch="tap": shows the content, or hides it.',
    },
    { keys: "Escape", action: "Hides the content until the next hover or focus." },
  ],
  accessibility:
    "The content is there for screen readers all the time, also while it is out of sight. It stays while the focus is inside, also when the pointer goes elsewhere, and one can move onto it. A text that has to scroll is a group with a name, which the arrow keys scroll. The button of touch says whether it is open. The content lies on a scrim that keeps 4.5:1 for text and muted text over any picture. In forced colours it lies on the page's colour with a border.",
  motion:
    "The content slides in within a quarter of a second, and a quick way across turns it round where it is. The picture grows a little with a transform. With an aside the pane unfolds, which lays out the pane and nothing around it. With reduced motion the content only fades in, and the picture doesn't grow.",
  variables: [
    {
      name: "--glowyx-hover-reveal-radius",
      type: "radius",
      default: "calc(var(--radius) * 1.25)",
      description: "The corner of the picture and of what comes over it.",
      part: ">div",
    },
    {
      name: "--glowyx-hover-reveal-pad",
      default: "1rem",
      description: "The space round the words.",
      part: "hover-reveal-content>div",
    },
    {
      name: "--glowyx-hover-reveal-duration",
      type: "time",
      default: ".25s",
      description: "How long the content takes to come and to go.",
      part: "hover-reveal-content>div",
    },
  ],
} as const satisfies Item;
