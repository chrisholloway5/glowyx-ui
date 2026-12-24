import type { UseEnterExitReturn } from "glowyx-ui";
import type { Item } from "../item.ts";
import type { PropDocs } from "../types.ts";

const rows: PropDocs<UseEnterExitReturn> = {
  mounted: {
    type: "boolean",
    description: "Whether to draw the element: while it is open, and until its way out has ended.",
  },
  motionProps: {
    type: "object",
    description:
      "For the element: `data-open` or `data-closed`, `data-starting-style` for the first moment, `data-ending-style` and `inert` while it leaves.",
  },
};

export default {
  kind: "hook",
  id: "use-enter-exit",
  title: "useEnterExit",
  description: "Keeps an element on the page until its way out has been drawn, then removes it.",
  category: "hooks",
  keywords: [
    "exit animation",
    "unmount animation",
    "presence",
    "transition",
    "mount",
    "fade out",
    "animate out",
  ],
  imports: ["useEnterExit"],
  usageImports: [{ from: "react", names: ["useRef"] }],
  usage: `export function Hint({ open }: { open: boolean }) {
  const hint = useRef<HTMLParagraphElement>(null);
  const { mounted, motionProps } = useEnterExit(open, hint);
  if (!mounted) return null;

  return (
    <p
      ref={hint}
      {...motionProps}
      className="transition-opacity data-ending-style:opacity-0 data-starting-style:opacity-0 motion-reduce:transition-none"
    >
      Press Enter to send.
    </p>
  );
}`,
  clientUsage: true,
  examples: ["use-enter-exit-basic", "use-enter-exit-keep", "use-enter-exit-keyframes"],
  exampleTitles: {
    "use-enter-exit-basic": "A bar that comes and goes",
    "use-enter-exit-keep": "The last words stay while it leaves",
    "use-enter-exit-keyframes": "With keyframes",
  },
  notes: [
    {
      id: "no-timer",
      title: "How long it waits",
      text: "Until the element's own transitions and animations have ended, however long your CSS makes them. There is no number to keep in step. Without any, as with `motion-reduce:transition-none`, it goes at once. Animations without an end don't count, nor do those of its children, so let the element itself take the longest. In a hidden tab nothing is drawn, and nothing is waited for.",
    },
    {
      id: "turning-round",
      title: "Opening again on the way out",
      text: "The element stays the same one, and a transition turns round from where it is. Keyframes can't: they begin again. For something people switch quickly, take a transition.",
    },
    {
      id: "first-render",
      title: "Already open at the start",
      text: "What is open in the first render is simply there. `initial: true` plays the way in then, too, but not on a page that came from a server, where the element was visible already. Keyframes under `data-open` run on such a page as soon as the browser draws it, before any script.",
    },
    {
      id: "while-it-leaves",
      title: "What it shows while it leaves",
      text: "The hook keeps the element, not its content. If the message is empty by the time the box fades, hold the last one, as the second example does.",
    },
    {
      id: "others",
      title: "Where you don't need it",
      text: "Dialog, Popover, Collapsible, Toast and the other popups do this already, with the same attributes, so the same classes work on them.",
    },
  ],
  signature:
    "useEnterExit(open: boolean, ref: RefObject<HTMLElement | null>, options?: UseEnterExitOptions): UseEnterExitReturn",
  parameters: {
    open: { type: "boolean", description: "Whether it should be there." },
    ref: {
      type: "RefObject<HTMLElement | null>",
      description: "The element that moves. Give it the same ref and `motionProps`.",
    },
    "options.initial": {
      type: "boolean",
      default: "false",
      description: "Also plays the way in when the component first appears already open.",
    },
    "options.onExited": {
      type: "() => void",
      description: "Called once the element is gone. Not when the whole component goes.",
    },
  },
  returns: { type: "UseEnterExitReturn", description: "What to draw, and how.", rows },
  accessibility:
    "On its way out the element is `inert`: nobody can press a button that is leaving, and screen readers don't find it. If the focus is inside, the browser drops it, so move it first, to what opened the element or to the field it belongs to.",
  motion:
    "The movement is all in your CSS. Write `motion-reduce:transition-none` or `motion-reduce:animate-none` beside it, and for people who asked for less motion the element comes and goes at once.",
} as const satisfies Item;
