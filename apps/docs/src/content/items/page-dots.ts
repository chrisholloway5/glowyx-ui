import type { PageDotsOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const props: PropDocs<PageDotsOwnProps> = {
  count: {
    type: "number",
    description: "Required. How many pages there are. With one or none, nothing is drawn.",
  },
  value: {
    type: "number",
    description:
      "The current page, counted from 0, when you hold it. One that is out of range is held at the nearest end.",
  },
  defaultValue: { type: "number", default: "0", description: "The page it begins with." },
  onValueChange: {
    type: "(value: number) => void",
    description: "Called with the page that somebody chose, counted from 0.",
  },
  variant: {
    type: '"dots" | "pill" | "line" | "numbers"',
    default: '"dots"',
    description:
      'dots are round, pill stretches the current one, line shares the width among thin segments, and numbers says "3 / 6", which nobody can press.',
  },
  size: {
    type: '"sm" | "md"',
    default: '"md"',
    description: "How large the dots are. A finger has 24px to hit in both.",
  },
  orientation: {
    type: '"horizontal" | "vertical"',
    default: '"horizontal"',
    description: "Whether they stand in a row or a column. Numbers always stand in a row.",
  },
  tone: {
    type: '"default" | "on-image"',
    default: '"default"',
    description: "on-image is white with a dark edge, which can be seen on any picture.",
  },
  max: {
    type: "number",
    default: "7",
    description:
      "How many are shown at once, at least 3. With more pages the row keeps its width and moves along, and the outer dots are smaller.",
  },
  panelId: {
    type: "(index: number) => string",
    description:
      "The id of the element that each one shows, when all of them are in the page. They are tabs then, with arrow keys.",
  },
  interactive: {
    type: "boolean",
    default: "true with onValueChange",
    description: "Whether they are buttons. Otherwise they are a picture with a text.",
  },
  progress: {
    type: "number | PageDotsTimer",
    description:
      "Fills the current one, for pages that move on by themselves: how far, from 0 to 1, or the progress of useAutoAdvance.",
  },
  label: {
    type: "string",
    default: '"Pages"',
    description: "What the group of buttons is called.",
  },
  labels: {
    type: "Partial<PageDotsLabels>",
    description:
      'The other words it says, as functions of the page, counted from 1, and the count: item ("Go to 3 of 6", or "Page 3" for a tab) and position ("3 of 6", when nothing can be pressed).',
  },
};

export default {
  kind: "component",
  id: "page-dots",
  title: "Page Dots",
  description: "Small dots that show which of a few slides or steps one is on.",
  category: "navigation",
  keywords: [
    "carousel indicator",
    "page control",
    "slide dots",
    "pagination dots",
    "stepper dots",
    "onboarding",
    "story progress",
  ],
  imports: ["PageDots"],
  usageImports: [{ from: "react", names: ["useState"] }],
  usage:
    'export function Slides() {\n  const [slide, setSlide] = useState(0);\n  return <PageDots label="Slides" count={5} value={slide} onValueChange={setSlide} />;\n}',
  clientUsage: true,
  examples: ["page-dots-basic", "page-dots-onboarding", "page-dots-many", "page-dots-timed"],
  exampleTitles: {
    "page-dots-basic": "Below something that people leaf through",
    "page-dots-onboarding": "Only a sign, with a button to go on",
    "page-dots-many": "Twenty in a window of seven",
    "page-dots-timed": "On pictures that move on by themselves",
  },
  notes: [
    {
      id: "which-form",
      title: "Buttons, tabs or a picture",
      text: "With `onValueChange` alone it is a group of buttons, for a slider that draws one slide at a time. When all slides are in the page, say with `panelId` which one each dot shows: they are tabs then, one stop for Tab with arrow keys, and each slide is a `tabpanel` with a name. Without `onValueChange` it only says where one is, and a button beside it goes on.",
    },
    {
      id: "buttons-beside-it",
      title: "Keep the other ways",
      text: "Dots are small and say nothing of what is behind them. Put Previous and Next beside them, and let those decide whether the last slide leads to the first. For more than about ten pages that people look for by number, take Pagination.",
    },
    {
      id: "timed",
      title: "Slides that change by themselves",
      text: "Hand on the `progress` of `useAutoAdvance`, and the current one fills while its time runs and stops while people read. Anything that moves on by itself needs a button that stops it.",
      code: 'const { playing, progress, stop } = useAutoAdvance({ ref, count, value, onValueChange });\n\n<PageDots\n  variant="line"\n  count={count}\n  value={value}\n  onValueChange={(next) => {\n    stop();\n    onValueChange(next);\n  }}\n  progress={playing ? progress : undefined}\n/>',
    },
  ],
  props: [{ component: "PageDots", rows: props, inherits: renderNote("div") }],
  variants: {
    axes: {
      variant: ["dots", "pill", "line", "numbers"],
      size: ["sm", "md"],
      orientation: ["horizontal", "vertical"],
      tone: ["default", "on-image"],
    },
    except: [
      {
        when: { variant: ["numbers"], orientation: ["vertical"] },
        why: "Numbers always stand in a row.",
      },
    ],
  },
  keyboard: [
    { keys: "Tab", action: "Goes through the buttons. Tabs are one stop, at the current one." },
    { keys: "Enter, Space", action: "Goes to that page." },
    {
      keys: "Arrow keys",
      action:
        "With panelId: go to the page before or after, and show it. Left and right in a row, up and down in a column.",
    },
    { keys: "Home, End", action: "With panelId: go to the first or the last page." },
  ],
  accessibility:
    'Without panelId a named group of buttons, "Go to 3 of 6", the current one with aria-current="true". It stays a stop of Tab and says that it can\'t be pressed. With panelId a tablist, whose tabs name their panels with aria-controls. When nothing can be pressed it is one picture, "3 of 6". The current one is larger, so it isn\'t told by colour alone, and in forced colours it has the colour of a selection. Dots outside the window can be reached with the keyboard, and the window goes to them.',
  motion:
    "The mark glides to the new page over 200 ms, and a long row moves along with it. With reduced motion both are there at once, and nothing fills by itself.",
  variables: [
    {
      name: "--glowyx-page-dots-fill",
      type: "color",
      default: "var(--primary)",
      description: "The dot of the page that shows. On a picture it stays white.",
      part: "page-dots-fill",
    },
  ],
} as const satisfies Item;
