import type { DeviceFrameOwnProps, DeviceFrameScreenOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const frame: PropDocs<DeviceFrameOwnProps> = {
  device: {
    type: '"phone" | "tablet" | "laptop" | "monitor" | "watch"',
    default: '"phone"',
    description: "What is drawn.",
  },
  orientation: {
    type: '"portrait" | "landscape"',
    default: '"portrait"',
    description: "How a phone or a tablet is held. The others have one way to stand.",
  },
  finish: {
    type: '"dark" | "light" | "outline"',
    default: '"dark"',
    description:
      "Near black, a soft grey, or only its lines, for a wireframe. The first two are the same in light and dark mode.",
  },
  size: {
    type: '"sm" | "md" | "lg" | "fill"',
    default: '"md"',
    description:
      "How wide it is when there is room: a phone 160, 240 or 320px, a tablet 240, 360 or 480px, a laptop or monitor 320, 480 or 640px, a watch 96, 144 or 192px. On its side it is the same device. fill takes the width of what it stands in. In less room it shrinks as a whole.",
  },
  camera: {
    type: '"dot" | "none"',
    default: '"dot"',
    description:
      "The dot of its camera. On a phone it lies over the top of the screen. A watch has none.",
  },
  statusBar: {
    type: "boolean | { time: string }",
    default: "false",
    description:
      "The row with the time and the battery above the content of a phone or a tablet. The time is a text and no clock; true shows 10:24. Leave it out for a screenshot that has its own.",
  },
  glow: {
    type: "boolean",
    default: "false",
    description: "Lays the brand's light under it.",
  },
  label: {
    type: "string",
    description:
      "What the picture shows, such as “The inbox on a phone”. Without it the device is decoration, and screen readers pass it by.",
  },
  interactive: {
    type: "boolean",
    default: "false",
    description:
      "Whether people can press and reach what is on the screen. Without it the content takes no pointer and no focus.",
  },
};

const screen: PropDocs<DeviceFrameScreenOwnProps> = {
  screenWidth: {
    type: "number",
    description:
      "Lays the content out at this width in px, such as 390 for a phone or 1280 for a laptop, and makes it smaller as a whole, so that a real page fits. Without it the content is as wide as the screen is drawn.",
  },
  scroll: {
    type: "boolean",
    default: "false",
    description:
      "Lets what is too tall be scrolled, instead of cutting it off. Give the device a label with it: the screen then takes the focus, for the arrow keys.",
  },
};

export default {
  kind: "component",
  id: "device-frame",
  title: "Device Frame",
  description: "Puts a screen of yours in a plain drawn phone, tablet, laptop, monitor or watch.",
  category: "media",
  keywords: ["mockup", "phone frame", "device mockup", "laptop", "screenshot", "app preview"],
  imports: ["DeviceFrame", "DeviceFrameScreen"],
  usage:
    'export function Preview() {\n  return (\n    <DeviceFrame label="The inbox on a phone">\n      <DeviceFrameScreen>\n        <img src="/inbox.webp" alt="" className="size-full object-cover" />\n      </DeviceFrameScreen>\n    </DeviceFrame>\n  );\n}',
  examples: [
    "device-frame-phone",
    "device-frame-live-page",
    "device-frame-pair",
    "device-frame-outline",
    "device-frame-interactive",
  ],
  exampleTitles: {
    "device-frame-phone": "A picture of an app",
    "device-frame-live-page": "A real page, scaled into a laptop",
    "device-frame-pair": "A phone in front of a laptop",
    "device-frame-outline": "For a wireframe",
    "device-frame-interactive": "With controls that work",
  },
  props: [
    { component: "DeviceFrame", rows: frame, inherits: renderNote("div") },
    { component: "DeviceFrameScreen", rows: screen, inherits: renderNote("div") },
  ],
  variants: {
    axes: {
      device: ["phone", "tablet", "laptop", "monitor", "watch"],
      orientation: ["portrait", "landscape"],
      finish: ["dark", "light", "outline"],
      size: ["sm", "md", "lg", "fill"],
    },
    except: [
      {
        when: { orientation: ["landscape"], device: ["laptop", "monitor", "watch"] },
        why: "Only a phone and a tablet can be turned.",
      },
      {
        when: { size: ["fill"], finish: ["light", "outline"] },
        why: "The width it takes has nothing to do with its finish, so it is drawn once for each device.",
      },
      {
        when: { size: ["fill"], orientation: ["landscape"] },
        why: "The width it takes has nothing to do with how it is held.",
      },
    ],
  },
  notes: [
    {
      id: "real-page",
      title: "A real page on the screen",
      text: "With `screenWidth` the content is laid out as on the device and then made smaller, so its text and gaps keep their proportions. Media queries inside still ask for the width of the window. The screen is a container, so container queries such as `@3xl:grid-cols-3` get the width of the device: use them in what should look like a laptop's page on a phone. What is `fixed` stays on the screen, at its edge.",
    },
    {
      id: "surface",
      title: "The surface of the screen",
      text: "The screen has the page's own background and text colour. A class on `DeviceFrameScreen` changes them under the content and under the status bar.",
      code: '<DeviceFrameScreen className="bg-primary text-primary-foreground">',
    },
    {
      id: "own-width",
      title: "A width of its own",
      text: 'A class such as `w-72` on `DeviceFrame` wins over `size`. The rest follows: edges, corners and content are measured in parts of the width. With `size="fill"` or a class, a server can\'t know that width. Content with `screenWidth` then finds its scale when the page wakes up; with `sm`, `md` and `lg` it is right from the first picture.',
    },
  ],
  keyboard: [
    { keys: "Arrow keys", action: "Scroll the screen that has the focus, with scroll set." },
  ],
  accessibility:
    "A page made smaller has text that nobody can read and buttons that nobody can hit. So by default the content is inert and the whole is one image with the name you give as label: say what it shows, not that it is a phone. Two devices that make one picture get one name, on an element around them. With interactive the content is live and the device a group: leave out screenWidth or choose a large size, so that targets keep at least 24px. Menus, dialogs and tooltips of live content open in the page, at their full size.",
  motion: "Nothing moves by itself. A video on the screen is yours to stop.",
  size: {
    limit: 3200,
    why: "Five devices, each with its own measures, held two ways and in three finishes, are drawn by code alone, where a picture of one of them would weigh more.",
  },
} as const satisfies Item;
