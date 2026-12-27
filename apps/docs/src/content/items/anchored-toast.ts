import type {
  AnchoredToasterProps,
  AnchoredToastOptions,
  UseAnchoredToastOptions,
} from "glowyx-ui";
import type { Item } from "../item.ts";
import { containerRow, sideRow } from "../shared/popups.ts";
import type { PropDocs } from "../types.ts";

const hookRows: PropDocs<UseAnchoredToastOptions> = {
  side: sideRow("the message", "the button", '"top"'),
  timeout: {
    type: "number",
    default: "1500",
    description: "How long it stays, in milliseconds. An error stays for 4000.",
  },
};

const showRows: PropDocs<AnchoredToastOptions> = {
  tone: {
    type: '"default" | "success" | "error"',
    default: '"default"',
    description:
      "success adds a tick. error adds a cross and the colour of errors, stays longer and is read at once.",
  },
  icon: {
    type: "ReactNode",
    description: "An icon in place of the tick or the cross, or false for none.",
  },
  timeout: { type: "number", description: "How long this one stays, in milliseconds." },
  anchor: {
    type: "Element | null",
    description:
      "The element it stands beside, in place of the one with anchorRef: one hook for many buttons.",
  },
};

const toasterRows: PropDocs<AnchoredToasterProps> = {
  container: containerRow("the messages"),
};

export default {
  kind: "component",
  id: "anchored-toast",
  title: "Anchored Toast",
  description: "A short word such as Copied, right at the button that was pressed.",
  category: "feedback",
  keywords: ["copied", "inline toast", "button feedback", "confirmation", "tooltip message"],
  imports: ["AnchoredToaster", "Button", "useAnchoredToast"],
  clientUsage: true,
  usage:
    'export function PinButton() {\n  const { anchorRef, show } = useAnchoredToast<HTMLButtonElement>();\n  return (\n    <Button ref={anchorRef} onClick={() => show("Pinned", { tone: "success" })}>\n      Pin\n    </Button>\n  );\n}\n\nexport function App() {\n  return (\n    <>\n      <PinButton />\n      {/* Once, in your root layout. Without it nothing appears. */}\n      <AnchoredToaster />\n    </>\n  );\n}',
  examples: ["anchored-toast-basic", "anchored-toast-failed", "anchored-toast-row"],
  picture: { press: "Copy link", after: 600 },
  exampleTitles: {
    "anchored-toast-basic": "Copying a link",
    "anchored-toast-failed": "When it didn't work",
    "anchored-toast-row": "Icon buttons in a table",
  },
  notes: [
    {
      id: "when-to-use",
      title: "When to use it",
      text: "People look at the button they press, and miss a message in the far corner of a wide screen. Use this for one or two words that say that a press worked. Anything longer, or with something to do in it, belongs in a Toast. To copy a text, Copy Button does all of it by itself.",
    },
    {
      id: "one-hook-for-many",
      title: "One hook for many buttons",
      text: "In a table or a toolbar, one hook does for all of the buttons: say with each call which one was pressed. There is one message to a button, and three on the page.",
      code: 'const { show } = useAnchoredToast();\n\n<Button onClick={(event) => show("Pinned", { anchor: event.currentTarget })}>Pin</Button>',
    },
    {
      id: "beside-a-toaster",
      title: "Beside the Toaster",
      text: "AnchoredToaster has a stack of its own, so its messages don't push out those of the Toaster. Render both once, in the root layout. If there are two of it, only the first shows anything.",
    },
  ],
  props: [
    { component: "useAnchoredToast()", rows: hookRows },
    { component: "show()", rows: showRows },
    { component: "AnchoredToaster", rows: toasterRows },
  ],
  variants: {
    axes: {
      tone: ["default", "success", "error"],
      side: ["top", "right", "bottom", "left"],
      icon: ["with", "without"],
    },
    except: [
      {
        when: { tone: ["success", "error"], side: ["right", "bottom", "left"] },
        why: "The sides are the same for every tone.",
      },
      {
        when: { tone: ["success"], icon: ["without"] },
        why: "Without its tick it looks like the default one.",
      },
    ],
  },
  accessibility:
    "Each press is read once, politely, by a live region that is always there, also while a modal dialog is open. An error is read at once. The message itself is hidden from screen readers: it holds nothing to act on, so it takes no focus and is no landmark. It doesn't take the pointer either, so a second press lands on the button. An open tooltip on the same button gives way to it.",
  motion:
    "It fades and moves 4px, and the tick draws itself in a quarter of a second. With reduced motion it is simply there.",
  variables: [
    {
      name: "--glowyx-anchored-toast-radius",
      type: "radius",
      default: "1rem",
      description: "The corner.",
    },
    {
      name: "--glowyx-anchored-toast-width",
      default: "18rem",
      description: "How wide it gets.",
    },
  ],
} as const satisfies Item;
