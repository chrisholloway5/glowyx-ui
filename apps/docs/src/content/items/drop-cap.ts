import type { DropCapOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import type { PropDocs } from "../types.ts";

const rows: PropDocs<DropCapOwnProps> = {
  lines: {
    type: "2 | 3 | 4 | 5",
    default: "3",
    description:
      "How many lines tall the letter is. In Japanese, Chinese and Korean it is always 2.",
  },
  variant: {
    type: '"drop" | "raised" | "margin" | "box"',
    default: '"drop"',
    description:
      "drop is sunk into the text, raised stands on the first line, margin hangs outside of the text in windows from 768 px, and box stands in a filled square.",
  },
  font: {
    type: '"heading" | "inherit"',
    default: '"heading"',
    description: "The font of the letter: that of headings, or that of the text.",
  },
  tone: {
    type: '"default" | "primary" | "glow"',
    default: '"default", or "primary" for box',
    description: "The colour of the letter, or of the square.",
  },
  smallCaps: {
    type: "number",
    default: "0",
    description:
      "Sets so many of the first words in small capitals, to lead from the letter into the text.",
  },
};

export default {
  kind: "component",
  id: "drop-cap",
  title: "Drop Cap",
  description: "A large first letter over several lines at the start of an article.",
  category: "typography",
  keywords: [
    "initial letter",
    "first letter",
    "large first letter",
    "editorial",
    "magazine",
    "first-letter",
    "small caps",
  ],
  imports: ["DropCap"],
  usage:
    "export function Opening({ text }: { text: string }) {\n  return <DropCap>{text}</DropCap>;\n}",
  examples: ["drop-cap-article", "drop-cap-box", "drop-cap-quotation", "drop-cap-raised"],
  exampleTitles: {
    "drop-cap-article": "The first paragraph of an article",
    "drop-cap-box": "A filled initial, and small capitals after it",
    "drop-cap-quotation": "A quotation, with its mark",
    "drop-cap-raised": "Raised above the first line",
  },
  notes: [
    {
      id: "one-paragraph",
      title: "It is the first paragraph",
      text: "Drop Cap is a `p`. Put the first paragraph in it, and the rest of the article after it. For another element, or for your own text component, use `render`.",
      code: "<DropCap render={<blockquote />}>{quote}</DropCap>",
    },
    {
      id: "when-not",
      title: "When it does nothing",
      text: "A text of fewer than 40 characters stays plain, since a letter of three lines needs lines beside it. So does text in a script whose letters join or stack, such as Arabic, Hindi or Thai: there the first letter alone is another shape. For that the page or the paragraph needs its `lang`.",
    },
    {
      id: "quotation-marks",
      title: "A quotation mark at the start",
      text: "Browsers count an opening mark as a part of the first letter, so both become large. That suits a quotation. If you want the letter alone, leave the opening mark out: many magazines do.",
    },
    {
      id: "margin",
      title: "Room for a letter in the margin",
      text: 'With `variant="margin"` the letter stands to the side of the text, which needs about 6em free there. In windows under 768 px it is sunk into the text.',
    },
  ],
  props: [
    {
      component: "DropCap",
      rows,
      inherits: {
        text: "Also takes any p attribute. More on render in",
        label: "Base UI's useRender",
        href: "https://base-ui.com/react/utils/use-render",
      },
    },
  ],
  variants: {
    axes: {
      variant: ["drop", "raised", "margin", "box"],
      lines: [2, 3, 4, 5],
      tone: ["default", "primary", "glow"],
    },
  },
  accessibility:
    "The letter is large by CSS alone and no element is put around it, so a screen reader reads whole words, and searching and copying find the text as it was written. The words in small capitals are written normally underneath. Sizes follow the text, at 200% too. Every tone has a contrast of at least 4.5:1 on the page.",
  variables: [
    {
      name: "--glowyx-drop-cap-lines",
      type: "number",
      default: "3",
      description: "How many lines the letter is high. The `lines` prop has no say then.",
    },
    {
      name: "--glowyx-drop-cap-radius",
      type: "radius",
      default: "calc(var(--radius) * 0.875)",
      description: "The corner of a `box`.",
    },
    {
      name: "--glowyx-drop-cap-fill",
      type: "color",
      default: "var(--primary)",
      description: "The ground of a `box`, and the letter itself with the tone `primary`.",
    },
  ],
} as const satisfies Item;
