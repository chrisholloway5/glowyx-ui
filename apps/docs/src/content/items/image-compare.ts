import type { ImageCompareOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const compare: PropDocs<ImageCompareOwnProps> = {
  value: {
    type: "number",
    description:
      "How much of the first side shows, from 0 to 100. Use with onValueChange to control it.",
  },
  defaultValue: {
    type: "number",
    default: "50",
    description: "Where the line is at first, when you do not control it.",
  },
  onValueChange: {
    type: "(value: number) => void",
    description: "Called with a multiple of step while the line moves.",
  },
  onValueCommitted: {
    type: "(value: number) => void",
    description: "Called once a drag, a press or a key has let go.",
  },
  orientation: {
    type: '"horizontal" | "vertical"',
    default: '"horizontal"',
    description: "Which way the line is dragged: sideways, or up and down. For slide only.",
  },
  mode: {
    type: '"slide" | "fade" | "side-by-side"',
    default: '"slide"',
    description:
      "slide: a line to drag between the two. fade: one turns into the other. side-by-side: both whole and no control, below each other where there are no 24rem for them.",
  },
  beforeLabel: {
    type: "string",
    default: '"Before"',
    description: "What stands on the first side.",
  },
  afterLabel: {
    type: "string",
    default: '"After"',
    description: "What stands on the second side.",
  },
  showLabels: {
    type: "boolean",
    default: "true",
    description:
      "Shows the two labels. One that has no room left on its side goes until there is room again.",
  },
  label: {
    type: "string",
    default: '"Compare"',
    description: "The name of the control, for screen readers. Say what is compared.",
  },
  valueLabel: {
    type: "(value: number) => string",
    default: '(value) => "Before 60%"',
    description:
      "What a screen reader says for a value. By default the first side's label and the figure.",
  },
  step: {
    type: "number",
    default: "1",
    description:
      "How far an arrow key goes. A drag moves the line smoothly all the same, and gives you the nearest step.",
  },
  disabled: { type: "boolean", default: "false", description: "The line can't be moved." },
  name: { type: "string", description: "Sends the value with a form, under this name." },
  form: { type: "string", description: "The id of a form that isn't around it." },
};

export default {
  kind: "component",
  id: "image-compare",
  title: "Image Compare",
  description: "Two pictures of the same thing with a line to drag between before and after.",
  category: "media",
  keywords: [
    "before and after",
    "comparison slider",
    "image diff",
    "juxtapose",
    "split view",
    "onion skin",
  ],
  imports: ["Image", "ImageCompare", "ImageCompareAfter", "ImageCompareBefore"],
  usage: `<ImageCompare label="Compare the room before and after">
  <ImageCompareBefore>
    <Image src="/before.jpg" alt="An empty room" width={960} height={600} />
  </ImageCompareBefore>
  <ImageCompareAfter>
    <Image src="/after.jpg" alt="The room with a sofa" width={960} height={600} />
  </ImageCompareAfter>
</ImageCompare>`,
  examples: [
    "image-compare-basic",
    "image-compare-vertical",
    "image-compare-fade",
    "image-compare-live-content",
    "image-compare-controlled",
  ],
  exampleTitles: {
    "image-compare-basic": "Before and after",
    "image-compare-vertical": "Up and down",
    "image-compare-fade": "Fade from one to the other",
    "image-compare-live-content": "Not only pictures",
    "image-compare-controlled": "Controlled, with a handle of its own",
  },
  props: [
    { component: "ImageCompare", rows: compare, inherits: renderNote("div") },
    {
      component: "ImageCompareBefore",
      rows: {
        children: {
          type: "ReactNode",
          description:
            "The first side: a picture, or anything else. It sets the size of the whole.",
        },
      },
      inherits: renderNote("div"),
    },
    {
      component: "ImageCompareAfter",
      rows: {
        children: {
          type: "ReactNode",
          description: "The second side. A picture of another shape is cut to the first one's box.",
        },
      },
      inherits: renderNote("div"),
    },
    {
      component: "ImageCompareHandle",
      rows: {
        children: {
          type: "ReactNode",
          description: "A look of your own for the handle, in place of the round one.",
        },
      },
      inherits: renderNote("div"),
    },
  ],
  variants: {
    axes: {
      mode: ["slide", "fade", "side-by-side"],
      orientation: ["horizontal", "vertical"],
      state: ["default", "disabled"],
    },
    except: [
      {
        when: { mode: ["fade", "side-by-side"], orientation: ["vertical"] },
        why: "Only a line can go up and down.",
      },
      {
        when: { mode: ["side-by-side"], state: ["disabled"] },
        why: "Side by side there is no control to disable.",
      },
    ],
  },
  notes: [
    {
      id: "size",
      title: "Its size",
      text: "It is as wide as its parent, and as high as the first side. Give the first picture a `ratio`, or its `width` and `height`, and the page doesn't jump when it arrives. A second picture of another shape is cut to the first one's box, so for an honest comparison take both from the same place and cut them alike. Set the corners on `ImageCompare`, for example `rounded-none`.",
    },
    {
      id: "phones",
      title: "On a phone",
      text: 'A finger that moves up or down on the picture scrolls the page; one that moves sideways drags the line, and a tap sets it. With `orientation="vertical"` those two would be the same movement, so there a finger drags by the handle only, and a tap anywhere still sets the line.',
    },
    {
      id: "anything",
      title: "Links and live content",
      text: "The two sides hold anything, not only pictures. A link or a button that can be seen can be pressed, and what is covered can't. When the keyboard reaches something that is covered, the line moves until it shows. Both sides are in the page at the same time, so an `id` in both would be there twice.",
    },
    {
      id: "handle",
      title: "A handle of your own",
      text: "Put an `ImageCompareHandle` with your own look into it, and it takes the place of the round one. It is a look only: the control stays, with its name and its keys. In a fade it runs along the bottom.",
      code: '<ImageCompareHandle>\n  <span className="block h-14 w-3 rounded-full bg-white shadow-md" />\n</ImageCompareHandle>',
    },
    {
      id: "print",
      title: "On paper",
      text: "Both sides are printed whole, beside each other, since nobody can drag there.",
    },
  ],
  keyboard: [
    {
      keys: "Arrow keys",
      action:
        "Move the line by a step the way they point. With a line that goes sideways, up is towards the end and down towards the start.",
    },
    { keys: "Page Up or Page Down", action: "Move it by ten." },
    {
      keys: "Home or End",
      action: "Move it to the start or the end, so that one side shows alone.",
    },
    { keys: "Escape", action: "Breaks off a drag, and puts the line back." },
  ],
  accessibility:
    "The control is one slider, named by label, whose value reads “Before 60%”. Both sides are always there for a screen reader, each with its label and its own alt text; say in the alt what is different. From right to left the first side is on the right, and the keys and the pointer go with it. In forced colours the line and the handle take the system's button colours.",
  motion: "Nothing moves by itself: the line follows the hand and jumps to a press.",
  size: {
    limit: 4100,
    why: "The line, the fade, both sides beside each other and what is printed are one structure, and links under the line go on working.",
  },
  variables: [
    {
      name: "--glowyx-image-compare-radius",
      type: "radius",
      default: "calc(var(--radius) * 1.25)",
      description: "The corner.",
    },
    {
      name: "--glowyx-image-compare-handle-size",
      default: "2.5rem",
      description: "How large the round handle on the line is.",
      part: "image-compare-knob",
    },
  ],
} as const satisfies Item;
