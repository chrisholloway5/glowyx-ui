import type { QuickExitOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import type { PropDocs } from "../types.ts";

const rows: PropDocs<QuickExitOwnProps> = {
  href: {
    type: "string",
    description:
      "Required. Where it leads: a harmless page of somebody else's that loads quickly, such as the weather.",
  },
  label: { type: "string", default: '"Leave this page"', description: "Its words." },
  shortcut: {
    type: "boolean",
    default: "true",
    description: "Leaves on Shift, pressed three times within five seconds, too.",
  },
  shortcutLabel: {
    type: "(left: number) => string",
    default: '"Press Shift 2 more times to leave"',
    description:
      "What a screen reader hears about the shortcut: with the link, where left is 3, and with each press.",
  },
  variant: {
    type: '"default" | "destructive"',
    default: '"default"',
    description:
      "destructive is red, for a site whose readers look for it. The default one draws no eyes to itself.",
  },
  size: { type: '"md" | "lg"', default: '"md"', description: "At least 44 or 52px high." },
  position: {
    type: '"top" | "bottom" | "static"',
    default: '"top"',
    description:
      "top and bottom keep it in that corner of the window, at the end of the line and over everything else. static leaves it where you put it.",
  },
  newTab: {
    type: "boolean",
    default: "false",
    description: "Opens href in a new tab as well, which then lies in front of this one.",
  },
  exitTitle: {
    type: "string",
    default: '"New tab"',
    description: "What the tab is called from the press until the other page is there.",
  },
  onExit: {
    type: "() => void",
    description:
      "Called when somebody leaves, after the page has begun to go. Nothing in it can hold them up.",
  },
  className: {
    type: "string",
    description: "Classes of the box around the link, which is what stands in the corner.",
  },
  style: { type: "CSSProperties", description: "Styles of that box." },
};

export default {
  kind: "component",
  id: "quick-exit",
  title: "Quick Exit",
  description: "Leaves a sensitive page at once, for people who must not be seen reading it.",
  category: "feedback",
  keywords: [
    "exit this page",
    "escape button",
    "hide page",
    "safety button",
    "domestic abuse",
    "helpline",
    "panic button",
  ],
  imports: ["QuickExit"],
  usage: '<QuickExit href="https://www.example.org/" />',
  examples: [
    "quick-exit-basic",
    "quick-exit-bottom",
    "quick-exit-in-a-header",
    "quick-exit-explained",
  ],
  exampleTitles: {
    "quick-exit-basic": "On a help page",
    "quick-exit-bottom": "In reach of the thumb",
    "quick-exit-explained": "Saying what it can't do",
  },
  notes: [
    {
      id: "what-it-cannot-do",
      title: "What it can't do",
      text: "It takes this page out of sight and out of the way of the Back button. It can't delete anything: pages that were opened before this one stay in the history, and the network keeps its record of addresses. Tell people so, in plain words, on the page itself, and how to use a private window. The last example is such a text.",
    },
    {
      id: "every-page",
      title: "On every page",
      text: "Put it into the layout of the whole site, as early as you can: right after the skip link, before the header. A link inside the site opens another page of it, and each of them needs its own way out. It is a plain link in the HTML that your server sends, so it works while the scripts are still on their way. Only then the page it leaves stays in the history.",
    },
    {
      id: "where-to",
      title: "Where to send people",
      text: "Choose a page that anybody may have open, that loads fast, and that isn't yours: news, the weather, a search. Not an empty one, which looks like something was hidden. The library doesn't load it beforehand, because that would show in the record of the network.",
    },
    {
      id: "leaving",
      title: "What happens at the press",
      text: "The page is emptied before anything is asked of the network, so a slow connection doesn't leave it standing. Open dialogs go with it, sound stops, the tab gets another name and loses its icon, and a page that would ask about unsaved changes isn't asked. Try it: the examples here really leave.",
    },
    {
      id: "shortcut",
      title: "Why Shift",
      text: "Escape closes things, and letters are typed. Shift alone does nothing, on every keyboard. Writing capital letters doesn't count, and any other key begins anew. The keys aren't heard while the focus is in a frame from another site, such as a video.",
    },
  ],
  props: [
    {
      component: "QuickExit",
      rows,
      inherits: {
        text: "The ref and any other attribute go to the link. See",
        label: "the a element",
        href: "https://developer.mozilla.org/docs/Web/HTML/Reference/Elements/a",
      },
    },
  ],
  variants: {
    axes: {
      variant: ["default", "destructive"],
      position: ["top", "bottom", "static"],
      size: ["md", "lg"],
    },
  },
  keyboard: [
    { keys: "Enter", action: "On the link, leaves." },
    { keys: "Shift, three times", action: "Leaves, wherever the focus is." },
  ],
  accessibility:
    "It is a link that says what it does, at least 44px high, and stands over everything, open dialogs too. A screen reader hears of the shortcut with the link, and after each press how many are left. Three dots in place of the arrow show the same. A modal dialog that keeps the focus in itself doesn't hide it from a screen reader, and the shortcut works there as anywhere.",
  motion: "None. Everything about it happens at once.",
  variables: [
    {
      name: "--glowyx-quick-exit-radius",
      type: "radius",
      default: "var(--glowyx-radius-control, calc(var(--radius) * 4))",
      description: "The corner.",
      part: "quick-exit-link",
    },
  ],
} as const satisfies Item;
