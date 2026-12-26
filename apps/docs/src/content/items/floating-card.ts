import type { FloatingCardCloseOwnProps, FloatingCardOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { partsNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const cardProps: PropDocs<FloatingCardOwnProps> = {
  position: {
    type: '"bottom-end" | "bottom-start" | "bottom-center" | "top-end" | "top-start"',
    default: '"bottom-end"',
    description: "The corner or the edge it stands at. A phone's width it fills in any case.",
  },
  layout: {
    type: '"stacked" | "inline"',
    default: '"stacked"',
    description:
      "The picture above the text, or small at its start. On a phone it is always small, so that the card takes a third of the screen at most.",
  },
  size: { type: '"sm" | "md"', default: '"md"', description: "18 or 22rem wide." },
  showAfter: {
    type: "{ seconds?: number; scrolled?: number; element?: RefObject<Element | null> }",
    description:
      "What it waits for: so many seconds, a part of the page from 0 to 1, or an element that has come into view. With several, the first that comes true, and never before the page is 3 seconds old. Without it, only those 3 seconds.",
  },
  rememberAs: {
    type: "string",
    description:
      "The key under which this browser remembers that it was closed. Without it, it comes again on the next page.",
  },
  version: {
    type: "string | number",
    description: "With another version it comes again, also to those who closed the last one.",
  },
  days: { type: "number", description: "After so many days it comes again." },
  open: {
    type: "boolean",
    description: "Whether it is open, when you decide that. It then waits for nothing.",
  },
  defaultOpen: {
    type: "boolean",
    description:
      "true shows it from the start, false never by itself. Without it, it waits for its moment.",
  },
  onOpenChange: {
    type: "(open: boolean, details: FloatingCardDetails) => void",
    description:
      'Called when it comes and when somebody closes it. details.reason is "moment", "close-press", "escape-key" or "action-press".',
  },
  closeOnAction: {
    type: "boolean",
    default: "false",
    description: "Whether a press on a button or link in FloatingCardActions closes it.",
  },
  strategy: {
    type: '"fixed" | "absolute"',
    default: '"fixed"',
    description:
      "fixed in the window, or absolute in the corner of a positioned box around it, where it takes no notice of other cards and bars.",
  },
  label: {
    type: "string",
    description: "Names it for screen readers when it has no FloatingCardTitle.",
  },
};

const closeProps: PropDocs<FloatingCardCloseOwnProps> = {
  label: {
    type: "string",
    default: '"Dismiss"',
    description: "What the button does, for screen readers.",
  },
};

export default {
  kind: "component",
  id: "floating-card",
  title: "Floating Card",
  description: "A small card in a corner for news or a question, that leaves the page in use.",
  category: "feedback",
  keywords: [
    "announcement",
    "what's new",
    "slide in",
    "corner popup",
    "promo card",
    "newsletter prompt",
    "survey",
  ],
  imports: [
    "Button",
    "FloatingCard",
    "FloatingCardActions",
    "FloatingCardClose",
    "FloatingCardDescription",
    "FloatingCardTitle",
  ],
  usage:
    'export function BoardsNews() {\n  return (\n    <FloatingCard rememberAs="boards-news" showAfter={{ scrolled: 0.5 }}>\n      <FloatingCardTitle>Boards are here</FloatingCardTitle>\n      <FloatingCardDescription>See your work in columns and drag it along.</FloatingCardDescription>\n      <FloatingCardActions>\n        <Button size="sm">Take a look</Button>\n      </FloatingCardActions>\n      <FloatingCardClose />\n    </FloatingCard>\n  );\n}',
  examples: [
    "floating-card-news",
    "floating-card-after-reading",
    "floating-card-inline",
    "floating-card-remembered",
  ],
  exampleTitles: {
    "floating-card-news": "A new feature",
    "floating-card-after-reading": "Halfway through a page",
    "floating-card-inline": "With a small picture beside it",
    "floating-card-remembered": "Closed until the next version",
  },
  notes: [
    {
      id: "place",
      title: "Where to put it",
      text: "Put it at the very end of your page or layout. It stands in the corner wherever it is written, but the Tab key and screen readers reach it in the order of the page. An element around it with a `transform` or a `filter` would hold it inside.",
    },
    {
      id: "moment",
      title: "When it comes",
      text: "It waits for its moment, and then until nobody is writing in a field, no dialog is open and the tab is in front. Of several cards on a page only one comes: closing it doesn't bring the next. With `open` you decide yourself, as for a button that says What's new.",
      code: "<FloatingCard open={open} onOpenChange={setOpen}>\n  …\n</FloatingCard>",
    },
    {
      id: "remembered",
      title: "Closed for good",
      text: "With `rememberAs` a press on the cross holds for the next visits in this browser, until there is another `version` or the `days` are over. The card is then drawn only once it is known whether somebody closed it, so it is never seen for a moment.",
    },
    {
      id: "bars",
      title: "Beside other bars",
      text: "It stands on the bars at its edge that use `useEdgeInset`, and tells the page how much room it takes, so that what gets the focus scrolls clear of it. While somebody writes on a phone it is out of the way, unless they write in the card.",
    },
  ],
  props: [
    { component: "FloatingCard", rows: cardProps, inherits: partsNote },
    { component: "FloatingCardClose", rows: closeProps },
  ],
  variants: {
    axes: {
      position: ["bottom-end", "bottom-start", "bottom-center", "top-end", "top-start"],
      layout: ["stacked", "inline"],
      size: ["sm", "md"],
      media: ["none", "picture"],
    },
    except: [
      {
        when: { layout: ["inline"], media: ["none"] },
        why: "Without a picture both layouts are the same.",
      },
      {
        when: {
          position: ["bottom-start", "bottom-center", "top-end", "top-start"],
          layout: ["inline"],
        },
        why: "The place changes nothing about the card.",
      },
      {
        when: { position: ["bottom-start", "bottom-center", "top-end", "top-start"], size: ["sm"] },
        why: "The place changes nothing about the card.",
      },
    ],
  },
  size: {
    limit: 4500,
    why: "Six parts, and the card has to know when to come: not while somebody writes, answers a dialog or has another card, and out of the way of a phone's keyboard.",
  },
  keyboard: [
    { keys: "Tab", action: "Reaches it in the order of the page, which should be last." },
    {
      keys: "Escape",
      action: "Closes it while the focus is in it, and gives the focus back to where it was.",
    },
  ],
  accessibility:
    "It is a region named by its title, not a dialog. It never takes the focus. When it comes, its title is said once, politely. The close button is 32px and last in the order. On a phone it takes at most a third of the height and scrolls inside.",
  motion:
    "It fades and moves 8px in 150 ms, and out the same way. With reduced motion it only fades.",
  variables: [
    {
      name: "--glowyx-floating-card-radius",
      type: "radius",
      default: "var(--radius)",
      description: "The corner.",
    },
    {
      name: "--glowyx-floating-card-pad",
      default: "1rem",
      description: "The space inside it.",
    },
    {
      name: "--glowyx-floating-card-width",
      default: "22rem",
      description: "How wide it is, unless the window is a phone's.",
    },
  ],
} as const satisfies Item;
