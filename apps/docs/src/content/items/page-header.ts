import type {
  PageHeaderActionOwnProps,
  PageHeaderActionsOwnProps,
  PageHeaderMediaOwnProps,
  PageHeaderOwnProps,
  PageHeaderTitleOwnProps,
} from "glowyx-ui";
import type { Item } from "../item.ts";
import { partsNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const headerProps: PropDocs<PageHeaderOwnProps> = {
  size: {
    type: '"sm" | "md" | "lg"',
    default: '"md"',
    description:
      "sm for a section of a page, md for a page, lg for the first page of an area. The actions of a small one are small too.",
  },
  variant: {
    type: '"plain" | "line" | "band"',
    default: '"plain"',
    description:
      "line draws a hairline below, band a muted surface with padding and, in dark mode, a soft light in its corner.",
  },
  align: {
    type: '"start" | "center"',
    default: '"start"',
    description: "center stacks all parts in the middle, the actions under the text.",
  },
  condense: {
    type: "boolean",
    default: "false",
    description:
      "Keeps a small bar with the title and the actions in view once the title has scrolled away.",
  },
};

const titleProps: PropDocs<PageHeaderTitleOwnProps> = {
  headingLevel: {
    type: "1 | 2 | 3 | 4 | 5 | 6",
    default: "1",
    description:
      "Which heading it is. 1 for the page, 2 or more for a section in it. It doesn't change the look.",
  },
  loading: {
    type: "boolean",
    default: "false",
    description:
      "Draws a grey line of the title's height while its words are on the way, so nothing moves when they come.",
  },
  loadingLabel: {
    type: "string",
    default: '"Loading"',
    description: "What a screen reader reads meanwhile.",
  },
};

const mediaProps: PropDocs<PageHeaderMediaOwnProps> = {
  label: {
    type: "string",
    description:
      "What the picture shows, when it says something that the title doesn't. Without it, it is hidden from screen readers.",
  },
};

const actionsProps: PropDocs<PageHeaderActionsOwnProps> = {
  overflow: {
    type: '"wrap" | "menu"',
    default: '"wrap"',
    description:
      "What happens to many actions: wrap gives them another line, menu keeps the main one and up to two more and puts the others in a menu.",
  },
  moreLabel: {
    type: "string",
    default: '"More actions"',
    description: "The name of the button that opens the menu.",
  },
};

const actionProps: PropDocs<PageHeaderActionOwnProps> = {
  main: {
    type: "boolean",
    default: "false",
    description:
      "The action that most people come for. It is filled, wide on a phone, and never goes into the menu. Mark one.",
  },
  icon: {
    type: "ReactNode",
    description: "Stands before the words, hidden from screen readers.",
  },
  href: {
    type: "string",
    description:
      "Makes it a link that looks like a button. Pass render too, to use your router's link.",
  },
  variant: {
    type: '"default" | "secondary" | "outline" | "ghost" | "destructive" | "link"',
    default: '"outline", or "default" with main',
    description: "The look, as on Button. A destructive one is red in the menu too.",
  },
  size: {
    type: '"sm" | "md" | "lg"',
    default: '"md", or "sm" in a small header',
    description: "The height, as on Button.",
  },
  loading: {
    type: "boolean",
    default: "false",
    description: "Shows a spinner and blocks clicks, as on Button.",
  },
};

export default {
  kind: "component",
  id: "page-header",
  title: "Page Header",
  description: "The top of a page: where you are, its title, a line about it, actions and tabs.",
  category: "navigation",
  keywords: ["title", "heading", "section header", "toolbar", "sticky header", "actions"],
  imports: [
    "PageHeader",
    "PageHeaderAction",
    "PageHeaderActions",
    "PageHeaderDescription",
    "PageHeaderTitle",
  ],
  usage:
    "<PageHeader>\n  <PageHeaderTitle>Members</PageHeaderTitle>\n  <PageHeaderDescription>Everyone who can open this workspace.</PageHeaderDescription>\n  <PageHeaderActions>\n    <PageHeaderAction>Export</PageHeaderAction>\n    <PageHeaderAction main>Add member</PageHeaderAction>\n  </PageHeaderActions>\n</PageHeader>",
  examples: [
    "page-header-basic",
    "page-header-full",
    "page-header-section",
    "page-header-condensing",
    "page-header-person",
  ],
  exampleTitles: {
    "page-header-full": "With everything",
    "page-header-section": "A section of a page",
    "page-header-condensing": "A bar that stays",
    "page-header-person": "A person",
  },
  notes: [
    {
      id: "parts",
      title: "The parts and their order",
      text: "Every part but the title can be left out, and leaves no gap. Each finds its place by itself, so write them in the order in which they should be read: `PageHeaderTop`, `PageHeaderMedia`, `PageHeaderTitle`, `PageHeaderDescription`, `PageHeaderMeta`, `PageHeaderActions`, `PageHeaderNav`. A screen reader and the Tab key follow that order. The layout goes by the width of the header and not of the window: under 40rem the actions stand below the text.",
    },
    {
      id: "actions",
      title: "Actions",
      text: 'Mark the one that matters with `main`. With `overflow="menu"` a narrow header shows it and one more; when there are over two in all, it shows the main one alone and puts the others behind a button. Only a `PageHeaderAction` can go into that menu. Anything else, such as a Split Button, always keeps its place. An entry of the menu presses the button it stands for, so one that submits a form or opens a dialog does so from there too.',
    },
    {
      id: "condense",
      title: "The bar that stays",
      text: "`condense` needs the header to stand in one element with the content of the page, such as your `main`, because it stays only as long as that element is in view. It also works in a box that scrolls. It keeps clear of a bar of yours at the top when `--glowyx-sticky-top` says how high that one is. A `PageHeaderNav` stays under the small bar; put your tabs after the header if they should scroll away. For links to places on the page, give the places a `scroll-margin-top` of the bar's 3.5rem.",
      lang: "css",
      code: "main {\n  --glowyx-sticky-top: 4rem;\n}",
    },
  ],
  props: [
    { component: "PageHeader", rows: headerProps, inherits: partsNote },
    { component: "PageHeaderTitle", rows: titleProps },
    { component: "PageHeaderMedia", rows: mediaProps },
    { component: "PageHeaderActions", rows: actionsProps },
    { component: "PageHeaderAction", rows: actionProps },
  ],
  size: {
    limit: 4_000,
    why: "Nine parts, two layouts, a bar that stays in view, and actions that are drawn as buttons, as links and as entries of a menu.",
  },
  variants: {
    axes: {
      size: ["sm", "md", "lg"],
      variant: ["plain", "line", "band"],
      align: ["start", "center"],
      state: ["default", "loading"],
    },
  },
  keyboard: [
    { keys: "Tab", action: "Goes through the links and buttons in the order of the code." },
    { keys: "Enter or Space", action: "On More actions: opens the menu." },
    { keys: "Up and Down arrows", action: "In the menu: go through the actions." },
    { keys: "Escape", action: "Closes the menu, and the focus returns to its button." },
  ],
  accessibility:
    "A header element with one heading in it. Inside main it is no landmark of its own. The small bar holds the same buttons as the header and not copies, so the focus stays where it is when the bar appears; the title in it is hidden from screen readers, as the heading has said it. What gets the focus by keyboard further down is scrolled clear of the bar. The picture before the title is hidden from screen readers unless it has a label.",
  motion:
    "The title in the small bar fades in over 150 ms, and is there at once when reduced motion is on. Nothing else moves.",
} as const satisfies Item;
