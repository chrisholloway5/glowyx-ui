import type { Item } from "../item.ts";

export default {
  kind: "hook",
  id: "use-input-kind",
  title: "useInputKind",
  description: "Tells whether somebody is using the keyboard, a mouse, a pen or a finger just now.",
  category: "hooks",
  keywords: [
    "input type",
    "touch or mouse",
    "pointer type",
    "keyboard user",
    "input modality",
    "what input",
    "touch device",
  ],
  imports: ["useInputKind"],
  usage: `export function PhotoHint() {
  const kind = useInputKind();

  if (kind === "touch") return <p>Swipe for the next photo.</p>;
  return <p>Press the right arrow for the next photo.</p>;
}`,
  clientUsage: true,
  examples: ["use-input-kind-basic", "use-input-kind-focus"],
  exampleTitles: {
    "use-input-kind-basic": "A hint that suits the hand",
    "use-input-kind-focus": "No keyboard over the list after a tap",
  },
  notes: [
    {
      id: "in-use",
      title: "What is in use, not what is there",
      text: "Many laptops have a touch screen, and tablets get a mouse. So this follows what was used last. To know what a device has, ask `useMediaQuery` for `(pointer: coarse)`. For a ring on what has the focus, `focus-visible:` is right and needs no script.",
    },
    {
      id: "signs",
      title: "What counts",
      text: "A press with a mouse, a pen or a finger, and a mouse that moves by 4 pixels or more. Of the keys, those with which one gets about or gives a command. In a text field only Tab, Escape and shortcuts count there, as a phone has Enter and arrows on its screen too.",
    },
    {
      id: "assistive",
      title: "Screen readers and voice control",
      text: "They often press without a pointer, and that counts as `keyboard`. A `click()` from a script counts as nothing.",
    },
    {
      id: "in-a-handler",
      title: "In a handler",
      text: "`getInputKind()` gives the same answer without rendering anything. Call it in the handler of an event, not while rendering.",
      code: `<Button onClick={() => open({ large: getInputKind() === "touch" })}>Open</Button>`,
    },
    {
      id: "frames",
      title: "Frames",
      text: "What is pressed inside an `iframe` isn't heard by the page around it.",
    },
  ],
  signature: "useInputKind(): InputKind | undefined",
  parameters: {},
  returns: {
    type: '"keyboard" | "mouse" | "pen" | "touch" | undefined',
    description:
      "What was used last. undefined until the first sign, on a server and while hydrating.",
  },
  accessibility:
    "Add hints with it, and never take a control away: people change from one to the other in the middle of a task. Rings on what has the focus must not depend on it.",
} as const satisfies Item;
