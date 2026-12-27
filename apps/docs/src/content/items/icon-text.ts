import type { IconTextOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const iconTextProps: PropDocs<IconTextOwnProps> = {
  icon: {
    type: "ReactNode",
    description:
      "The drawing. Screen readers skip it. Without one the words stand alone, with no gap before them.",
  },
  iconSide: {
    type: '"start" | "end"',
    default: '"start"',
    description: "Before or after the words, in the direction they are read.",
  },
  valign: {
    type: '"first-line" | "center"',
    default: '"first-line"',
    description:
      'What the icon is centred on when the words take several lines: the first one, or all of them. It makes no difference with layout="inline".',
  },
  gap: {
    type: '"tight" | "normal"',
    default: '"normal"',
    description: "The room between the two, which grows with the text.",
  },
  iconTone: {
    type: '"inherit" | "muted" | "primary" | "success" | "warning" | "error"',
    default: '"inherit"',
    description: "The colour of the icon alone. inherit is that of the words.",
  },
  iconSize: {
    type: '"text" | "large" | "own"',
    default: '"text"',
    description:
      "text is 1.1 times the size of the text, and large 1.5 times, for a line and its detail. own leaves the drawing as it comes.",
  },
  iconLabel: {
    type: "string",
    description:
      "What the icon says, when the words don't say it. Screen readers read it before them.",
  },
  layout: {
    type: '"block" | "inline"',
    default: '"block"',
    description:
      "A row of its own, or part of a sentence, where no line ends between the icon and the word beside it.",
  },
};

export default {
  kind: "component",
  id: "icon-text",
  title: "Icon Text",
  description: "Puts an icon beside words so that it sits right at any size and on any lines.",
  category: "typography",
  keywords: ["icon", "label", "align", "leading icon", "fact", "meta", "typography"],
  imports: ["IconText"],
  usage:
    'import { ClockIcon } from "lucide-react";\n\nexport function OpeningHours() {\n  return <IconText icon={<ClockIcon />}>Open until 18:00</IconText>;\n}',
  examples: [
    "icon-text-facts",
    "icon-text-wrapping",
    "icon-text-inline",
    "icon-text-sizes",
    "icon-text-with-meaning",
  ],
  exampleTitles: {
    "icon-text-wrapping": "Several lines",
    "icon-text-inline": "In a sentence",
    "icon-text-with-meaning": "An icon that says something",
  },
  notes: [
    {
      id: "size",
      title: "Size, weight and colour",
      text: 'They all come from the text around it, so set them there or with `className`. An icon that brings a width and a height of its own is still drawn in the size of the text. To keep the drawing\'s own size set `iconSize="own"`.',
    },
    {
      id: "meaning",
      title: "When the icon says something",
      text: "An icon is hidden from screen readers, since it usually repeats the words. When it adds something, such as a tick or a cross, say it in `iconLabel`. Colour alone never does: a green and a grey tick are the same to many people.",
      code: '<IconText icon={<LockIcon />} iconLabel="Private:">\n  Notes for the board\n</IconText>',
    },
    {
      id: "arrows",
      title: "Arrows from right to left",
      text: "Put `data-flip` on an icon that points along the text, and it turns round where the text runs from right to left. Clocks and ticks stay as they are.",
      code: '<IconText iconSide="end" icon={<ArrowRightIcon data-flip />}>\n  All events\n</IconText>',
    },
    {
      id: "neighbours",
      title: "Lists and buttons",
      text: "For a list whose bullets are icons take List, and for something to press with an icon alone Icon Button. A Button places its icon by itself.",
    },
  ],
  props: [{ component: "IconText", rows: iconTextProps, inherits: renderNote("span") }],
  variants: {
    axes: {
      layout: ["block", "inline"],
      iconSide: ["start", "end"],
      valign: ["first-line", "center"],
      iconSize: ["text", "large", "own"],
      iconTone: ["inherit", "muted", "primary", "success", "warning", "error"],
    },
    except: [
      {
        when: { layout: ["inline"], valign: ["center"] },
        why: "Inside a sentence the icon belongs to the line it stands on.",
      },
    ],
  },
  accessibility:
    "A span with the icon hidden from screen readers. iconLabel is read before the words, on whichever side the icon stands. The label isn't seen, so it mustn't say something that everybody needs. In forced colours the icon has the colour of the text.",
  variables: [
    {
      name: "--glowyx-icon-text-gap",
      default: "0.45em",
      description: "The space between the icon and the words.",
      part: ["icon-text", "icon-text-icon>svg"],
    },
    {
      name: "--glowyx-icon-text-icon-size",
      default: "1.1em",
      description: "How large the icon is, unless it keeps its `own` size.",
      part: "icon-text-icon>svg",
    },
  ],
} as const satisfies Item;
