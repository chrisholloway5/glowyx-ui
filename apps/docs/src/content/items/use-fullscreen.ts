import type { UseFullscreenReturn } from "glowyx-ui";
import type { Item } from "../item.ts";
import type { PropDocs } from "../types.ts";

const rows: PropDocs<UseFullscreenReturn> = {
  supported: {
    type: "boolean",
    description:
      "Whether it can be done here. `false` on a server and in the first render, so show the button only when it is `true`.",
  },
  active: {
    type: "boolean",
    description:
      "Whether the element is over the whole screen now. It follows the browser, not the calls.",
  },
  enter: {
    type: "() => void",
    description:
      "Asks for it. Browsers say yes only while they handle a press or a key. A refusal changes nothing.",
  },
  exit: { type: "() => void", description: "Ends it, if this element is the one shown." },
  toggle: { type: "() => void", description: "One or the other, for a button." },
};

export default {
  kind: "hook",
  id: "use-fullscreen",
  title: "useFullscreen",
  description: "Shows one element over the whole screen, and says when that begins and ends.",
  category: "hooks",
  keywords: ["fullscreen", "full screen", "maximize", "requestFullscreen", "presentation"],
  imports: ["Button", "useFullscreen"],
  usageImports: [{ from: "react", names: ["useRef"] }],
  usage:
    'export function Plan() {\n  const plan = useRef<HTMLDivElement>(null);\n  const { supported, active, toggle } = useFullscreen(plan);\n\n  return (\n    <div ref={plan} className="bg-background">\n      <img src="/plan.png" alt="Plan of the ground floor" />\n      {supported && <Button onClick={toggle}>{active ? "Leave full screen" : "Full screen"}</Button>}\n    </div>\n  );\n}',
  clientUsage: true,
  examples: ["use-fullscreen-basic", "use-fullscreen-popups"],
  exampleTitles: { "use-fullscreen-popups": "With a list that opens" },
  notes: [
    {
      id: "popups",
      title: "Menus, lists and dialogs",
      text: "While an element is over the whole screen, the browser shows nothing that stands outside it, and our popups stand at the end of the page. Pass the element's ref as their `container`.",
      code: "<MenuContent container={plan}>",
    },
    {
      id: "background",
      title: "A background of its own",
      text: "Behind the element the browser puts black. Give it `bg-background`, and `overflow-y-auto` if there may be more in it than fits.",
    },
    {
      id: "iphone",
      title: "On an iPhone",
      text: "An iPhone may show only a video over the whole screen, and does so in its own player. Name the video that is in your element, and it is used where nothing else can be. Without one `supported` is `false` there.",
      code: "const { supported, toggle } = useFullscreen(player, { video });",
    },
    {
      id: "in-a-frame",
      title: "In an iframe",
      text: 'The page around it has to allow it, with `allow="fullscreen"` on the iframe. Otherwise `supported` is `false`.',
    },
  ],
  signature:
    "useFullscreen(ref: RefObject<HTMLElement | null>, options?: UseFullscreenOptions): UseFullscreenReturn",
  parameters: {
    ref: {
      type: "RefObject<HTMLElement | null>",
      description: "The element to show. It may come later, or be replaced.",
    },
    "options.video": {
      type: "RefObject<HTMLVideoElement | null>",
      description: "The video inside it, for an iPhone.",
    },
    "options.onActiveChange": {
      type: "(active: boolean) => void",
      description: "Called when it has begun or ended, however that came about.",
    },
  },
  returns: {
    type: "UseFullscreenReturn",
    description:
      "What it is, and what to do. The three functions stay the same on every render. When the component goes, it is ended.",
    rows,
  },
  accessibility:
    "The focus stays where it was. Escape is the browser's own way out and reaches no script, so nothing of yours closes with the same press. Keep a button inside the element as well, for people who have no Escape key.",
} as const satisfies Item;
