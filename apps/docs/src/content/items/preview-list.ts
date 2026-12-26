import type { PreviewListItemOwnProps, PreviewListOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const listProps: PropDocs<PreviewListOwnProps> = {
  place: {
    type: '"pointer" | "side" | "row"',
    default: '"pointer"',
    description:
      "Where the pictures show: in a frame beside the pointer, in one that stands beside the list and stays in the window with it, or in the row itself, which opens for it.",
  },
  ratio: {
    type: "number",
    default: "4 / 3",
    description: "Width divided by height of the frame. The pictures fill it.",
  },
  width: {
    type: "number",
    default: "280",
    description: "How wide the frame is, in px, from 80 to 960.",
  },
  size: {
    type: '"md" | "lg"',
    default: '"md"',
    description: "How high the rows are and how large their words.",
  },
  narrow: {
    type: '"thumbnail" | "none"',
    default: '"thumbnail"',
    description:
      "What a list narrower than 40rem has instead of the frame, and every list on a touch screen: a small picture at the end of each row, or none.",
  },
  children: {
    type: "ReactNode",
    description: "The rows, each a PreviewListItem.",
  },
};

const itemProps: PropDocs<PreviewListItemOwnProps> = {
  preview: {
    type: "ReactNode",
    description:
      "The picture, mostly an img or an Image. It fills the frame, and is hidden from screen readers. No links or buttons in it.",
  },
  children: {
    type: "ReactNode",
    description:
      "The words of the row. The first stands at its start, and what follows, such as a year, at its end.",
  },
};

export default {
  kind: "effect",
  id: "preview-list",
  title: "Preview List",
  description: "A list of links that shows a picture of each one as you go through it.",
  category: "interactive-effects",
  keywords: [
    "hover image list",
    "image reveal on hover",
    "project list",
    "cursor image",
    "portfolio list",
  ],
  imports: ["PreviewList", "PreviewListItem"],
  usage:
    'export function Work() {\n  return (\n    <PreviewList aria-label="Projects">\n      <PreviewListItem href="/work/library" preview={<img src="/library.jpg" alt="" />}>\n        Harbour library <span>2026</span>\n      </PreviewListItem>\n      <PreviewListItem href="/work/bridge" preview={<img src="/bridge.jpg" alt="" />}>\n        Footbridge over the Lune <span>2025</span>\n      </PreviewListItem>\n    </PreviewList>\n  );\n}',
  notes: [
    {
      id: "rows",
      title: "The rows",
      text: "Make each `PreviewListItem` a direct child of the list, or a component of yours that draws one: from the order of its children the list knows which way the pictures slide. The props of a row go to its link, so `target`, `onClick` and `render` work as on any link. For a picture at one link in running text, use `PreviewCard`.",
    },
    {
      id: "loading",
      title: "What is loaded",
      text: "The first three pictures, once the list is near the window, and then those of two rows on either side of the one in question. Until a picture is there its row shows a grey surface. The server's HTML holds the small pictures of all rows, for phones. Give an `img` `loading=\"lazy\"`, as `Image` has it from the start, and a wide window doesn't load them.",
    },
    {
      id: "at-rest",
      title: "At rest",
      text: 'With `place="side"` and `place="row"` the first row\'s picture shows until people go to another one, and theirs stays when they leave. So the list keeps its height, and nothing under it moves. Give the first row a picture.',
    },
    {
      id: "meaning",
      title: "Pictures with a meaning",
      text: "The pictures only set a mood, and nobody needs them to choose a row. Say in the row's words what matters about it.",
    },
  ],
  examples: [
    "preview-list-projects",
    "preview-list-side",
    "preview-list-row",
    "preview-list-articles",
  ],
  exampleTitles: {
    "preview-list-projects": "A studio's work",
    "preview-list-side": "Beside the list",
    "preview-list-row": "In the row",
    "preview-list-articles": "Small pictures, as on a phone",
  },
  props: [
    {
      component: "PreviewList",
      rows: listProps,
      inherits: { ...renderNote("div"), text: "Also takes any ul attribute. More on render in" },
    },
    {
      component: "PreviewListItem",
      rows: itemProps,
      inherits: {
        ...renderNote("div"),
        text: "Also takes any attribute of a link. More on render in",
      },
    },
  ],
  variants: {
    axes: {
      place: ["pointer", "side", "row"],
      size: ["md", "lg"],
      narrow: ["thumbnail", "none"],
    },
    except: [
      {
        when: { place: ["side", "row"], narrow: ["none"] },
        why: "What a narrow list shows is the same for every place.",
      },
      {
        when: { size: ["lg"], narrow: ["none"] },
        why: "Without pictures only the words are left, and their size is drawn with them.",
      },
    ],
  },
  keyboard: [
    { keys: "Tab", action: "Goes from row to row, and shows the picture of each." },
    { keys: "Enter", action: "Follows the link." },
    { keys: "Escape", action: "Puts the frame at the pointer or at the row away." },
  ],
  accessibility:
    "It is a plain list of links, each as wide as its row. The pictures are hidden from screen readers. For the keyboard the frame stands under the row's end, or above it where the window ends, and never over the row's own words. Escape puts it away.",
  motion:
    "The frame follows the pointer and leans by up to two degrees the way it goes. The pictures slide past each other as on a strip of film. With reduced motion the frame stands still at the row's end, and the pictures change with a fade.",
  picture: { example: "preview-list-projects", hover: "Footbridge over the Lune", after: 700 },
  panel: {
    stage: "wide",
    controls: {
      PreviewList: {
        ratio: false,
        width: { range: [160, 480, 20] },
      },
    },
  },
  size: {
    limit: 4_200,
    why: "It is three ways of showing a picture and a fourth for phones, in one file: a frame that follows the pointer, finds its side of the window and stands still for the keyboard, one beside the list, rows that open, and small pictures. Half of it is CSS.",
  },
  variables: [
    {
      name: "--glowyx-preview-list-pad",
      default: "1rem",
      description: "The space above and below the words of a row.",
      part: "preview-list-item>div",
    },
    {
      name: "--glowyx-preview-list-thumbnail-width",
      default: "4.5rem",
      description: "How wide the small picture at the end of a row is.",
      part: "preview-list-item>div",
    },
  ],
} as const satisfies Item;
