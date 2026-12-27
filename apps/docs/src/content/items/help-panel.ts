import type {
  HelpLinkOwnProps,
  HelpPanelContentOwnProps,
  HelpPanelLabels,
  HelpPanelOwnProps,
  HelpPanelProviderProps,
  HelpTopic,
  UseHelpPanelReturn,
} from "glowyx-ui";
import type { Item } from "../item.ts";
import { renderNote } from "../shared/parts.ts";
import { containerRow } from "../shared/popups.ts";
import type { PropDocs } from "../types.ts";

const provider: PropDocs<HelpPanelProviderProps> = {
  topics: {
    type: "Record<string, HelpTopic>",
    description: "The topics by their id. What a topic holds is in the table below.",
  },
  load: {
    type: "(id: string, { signal }) => Promise<HelpTopic | null>",
    description:
      "Fetches a topic that isn't in topics, once for each visit. Return nothing for an id that doesn't exist. The signal is aborted when somebody goes on to another topic.",
  },
  topic: {
    type: "string | null",
    description:
      "The id of the topic that is open, null when the panel is closed. Use with onTopicChange to control it.",
  },
  defaultTopic: {
    type: "string | null",
    default: "null",
    description: "The topic that is open at first, and on another page if the panel is open then.",
  },
  onTopicChange: {
    type: "(topic: string | null) => void",
    description: "Called with the id of another topic, and with null when the panel closes.",
  },
  home: {
    type: "string",
    description:
      "The id that a HelpLink without a topic opens, and that stands in for an unknown one.",
  },
  page: {
    type: "string",
    description:
      "The address of the page, from your router. When it changes, an open panel goes to defaultTopic or home, and closes when there is neither.",
  },
  helpHref: {
    type: "string",
    description:
      "The address of the whole help. A link to it stands under every topic, and beside what failed.",
  },
  labels: {
    type: "Partial<HelpPanelLabels>",
    description: "The words that the panel writes itself. See the last table.",
  },
  children: { type: "ReactNode", description: "The page and the panel." },
};

const topic: PropDocs<HelpTopic> = {
  title: { type: "string", description: "Names the panel while the topic is open. Required." },
  content: {
    type: "ReactNode",
    description:
      "Paragraphs, lists, headings from h3 on and pictures. A HelpLink in it leads to another topic. Required.",
  },
  more: {
    type: "{ label: string; href: string }[]",
    description: "Links under it, such as to the long article.",
  },
};

const panel: PropDocs<HelpPanelOwnProps> = {
  mode: {
    type: '"auto" | "beside" | "over"',
    default: '"auto"',
    description:
      "beside takes room next to the page, over is a drawer that leaves the page in use, and on a phone a sheet. auto is beside while the element around the panel is 60rem wide or more.",
  },
  size: { type: '"sm" | "md"', default: '"md"', description: "20 or 24rem wide." },
  side: {
    type: '"start" | "end"',
    default: '"end"',
    description: "The side it stands on, in the reading direction.",
  },
  container: containerRow("a drawer or a sheet"),
  children: { type: "ReactNode", description: "Default: a HelpPanelContent." },
};

const link: PropDocs<HelpLinkOwnProps> = {
  topic: { type: "string", description: "The id of the topic. Default: the provider's home." },
  label: {
    type: "string",
    description:
      'The subject, which names the icon and is added to a text such as "Learn more" for screen readers. Default: the title of the topic, when that is known.',
  },
  children: {
    type: "ReactNode",
    description: "The text of the link. Without it, a question mark in a ring.",
  },
};

const content: PropDocs<HelpPanelContentOwnProps> = {
  headingLevel: { type: "2 | 3 | 4", default: "2", description: "The level of the topic's title." },
};

const hook: PropDocs<UseHelpPanelReturn> = {
  topic: { type: "string | null", description: "The id of the topic that is open." },
  open: {
    type: "(id?: string, options?: { focus?: boolean }) => void",
    description:
      "Opens a topic, or home. The focus goes to its title: with focus: false it stays, for a panel that opens by itself. On a phone the sheet takes it all the same.",
  },
  close: {
    type: "() => void",
    description: "Closes the panel. A focus in it goes back to where it was.",
  },
  back: {
    type: "() => void",
    description:
      "Goes back to the topic before, if the last one was opened by a link in the panel.",
  },
  canGoBack: { type: "boolean", description: "Whether there is one." },
};

const labels: PropDocs<HelpPanelLabels> = {
  help: {
    type: "(subject?: string) => string",
    default: '"Help: tax number"',
    description: "The name of a HelpLink that is an icon.",
  },
  about: {
    type: "(subject: string) => string",
    default: '": tax number"',
    description: "Added for screen readers to a HelpLink with a text.",
  },
  back: { type: "string", default: '"Back"', description: "The arrow to the topic before." },
  close: { type: "string", default: '"Close help"', description: "The cross." },
  loading: {
    type: "string",
    default: '"Loading…"',
    description: "Stands for the title until the topic is there.",
  },
  failed: {
    type: "string",
    default: '"This help couldn\'t be loaded."',
    description: "Said when load fails.",
  },
  retry: { type: "string", default: '"Try again"', description: "The button beside it." },
  missingTitle: {
    type: "string",
    default: '"Help"',
    description: "The title when there is no such topic, or none that loads.",
  },
  missing: {
    type: "string",
    default: '"There is no help on this yet."',
    description: "The text then.",
  },
  more: {
    type: "string",
    default: '"More on this"',
    description: "Names the links under a topic, for screen readers.",
  },
  all: { type: "string", default: '"All help"', description: "The link to helpHref." },
};

export default {
  kind: "component",
  id: "help-panel",
  title: "Help Panel",
  description: "Help beside the work: a panel that any label or heading can open at its own topic.",
  category: "overlays",
  keywords: [
    "contextual help",
    "help sidebar",
    "documentation drawer",
    "learn more",
    "info panel",
    "help center",
  ],
  imports: ["HelpLink", "HelpPanel", "HelpPanelProvider"],
  usage:
    '<HelpPanelProvider\n  topics={{\n    "tax-number": {\n      title: "Tax number",\n      content: <p>Eleven digits, on every letter from the tax office.</p>,\n    },\n  }}\n>\n  <div className="flex">\n    <main className="min-w-0 flex-1">\n      Your tax number <HelpLink topic="tax-number" />\n    </main>\n    <HelpPanel />\n  </div>\n</HelpPanelProvider>',
  examples: [
    "help-panel-form",
    "help-panel-between-topics",
    "help-panel-loaded",
    "help-panel-over",
  ],
  picture: { example: "help-panel-between-topics" },
  exampleTitles: {
    "help-panel-form": "Fields with help of their own",
    "help-panel-between-topics": "From topic to topic, and back",
    "help-panel-loaded": "Topics from a server",
    "help-panel-over": "Over the page, and on a phone a sheet",
  },
  notes: [
    {
      id: "where",
      title: "Where it goes",
      text: "Put the provider around the page and the panel, in a layout that stays while people move about. HelpPanel comes after the page's content, in a row. It looks at the width of that row: from 60rem on it stands beside the page, below that it is a drawer, and on a phone a sheet. A help button in the header is a HelpLink without a topic.",
    },
    {
      id: "pages",
      title: "When people change the page",
      text: "Pass the address as `page`. An open panel then stays open and shows the help of the new page, and a closed one stays closed.",
      code: '<HelpPanelProvider page={pathname} home="start" topics={topics}>',
    },
    {
      id: "words",
      title: "How much help",
      text: 'For one sentence, write it under the field with FieldDescription: everybody sees it there. Take a topic for what needs a list, an example or a picture. Give a text link words that say what it is about, or a `label`: a page with five links that say "Learn more" is hard to use for people who hear it.',
    },
    {
      id: "html",
      title: "Topics from a content system",
      text: "`content` is React, so nothing in it runs by itself. If your server sends HTML, clean it before you show it. The panel gives spacing to paragraphs, lists and headings inside, with or without a typography plugin.",
    },
  ],
  props: [
    { component: "HelpPanelProvider", rows: provider },
    { component: "HelpTopic", rows: topic },
    {
      component: "HelpPanel",
      rows: panel,
      inherits: {
        text: "Its other props go to the panel. When it lies over the page, it is a",
        label: "Drawer",
        href: "/docs/components/drawer/",
      },
    },
    { component: "HelpLink", rows: link, inherits: renderNote("button") },
    { component: "HelpPanelContent", rows: content, inherits: renderNote("div") },
    { component: "useHelpPanel", rows: hook },
    { component: "labels", rows: labels },
  ],
  // The look of `over` is Drawer's and Bottom Sheet's, and those of a whole table can't be open at once.
  variants: {
    axes: {
      side: ["end", "start"],
      size: ["sm", "md"],
      state: ["ready", "loading"],
    },
  },
  keyboard: [
    { keys: "Enter or Space", action: "On a HelpLink, opens its topic, or closes it when open." },
    { keys: "Escape", action: "In the panel, closes it. In the page beside it nothing happens." },
    { keys: "Tab", action: "Goes on through the panel. Beside the page it isn't held there." },
  ],
  accessibility:
    "Beside the page it is a complementary region named by the topic's title, as a drawer a dialog that leaves the page in use, and as a sheet a modal dialog. A HelpLink says whether its topic is open, and its name has the subject. A press moves the focus to the topic's title, and closing the panel brings it back to the link. Somebody who types in the page meanwhile keeps the focus. A topic that arrives late is said politely, and a failure at once.",
  motion:
    "Beside the page it fades in over 150 ms. A drawer and a sheet slide in. With reduced motion on, all of them appear at once.",
  size: {
    limit: 5000,
    why: "Five parts in one file: the topics with loading and the way back, the link, the content, and three frames for wide, narrow and phone.",
  },
  variables: [
    {
      name: "--glowyx-help-panel-width",
      default: "24rem",
      description: "How wide the panel is beside the page.",
    },
  ],
} as const satisfies Item;
